import { forgetApiBase, getApiBase } from "./server_address_services";
import { clearSession, loadSession, saveSession } from "./session_services";

let refreshing: Promise<string | null> | null = null;

export interface ApiErrorBody {
    error?: string;
    /** Seconds until the caller may try again (too_many_attempts). */
    retry_after?: number;
    /** Field -> messages, from Marshmallow (validation_error). */
    details?: Record<string, string[]>;
}

/**
 * The shape of the error being received from the server.
 */
export class ApiError extends Error {
    status: number;
    code: string;
    details?: ApiErrorBody;

    constructor(status: number, code: string, details?: ApiErrorBody) {
        super(code);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

/**
 * Guard check for checking the returned API error.
 * @param err Error received from the server
 * @returns 
 */
export function isApiError(err: unknown): err is ApiError {
    return err instanceof ApiError || (err instanceof Error && err.name === "ApiError");
}

async function request(path: string, options: RequestInit, token?: string) {
    const headers = new Headers(options.headers);
    if (options.body) headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);

    const base = await getApiBase();
    try {
        return await fetch(`${base}/api${path}`, { ...options, headers });
    } catch (err) {
        // The tunnel may have restarted under a new address; look it up again once
        forgetApiBase();
        const fresh = await getApiBase();
        if (fresh === base) throw err;
        return fetch(`${fresh}/api${path}`, { ...options, headers });
    }
}

/**
 * Base request function for the backend API. Every service function (`getUsers`,
 * `loginAdmin`, ...) should wrap this instead of calling `fetch` directly, so that the
 * base URL, auth header, token refresh, and error handling live in one place.
 *
 * What it does on each call:
 * 1. Builds the URL as `{server address}/api{path}`. Pass only the part after
 *    `/api`, e.g. `"/admin/users"`. The address comes from `getApiBase()`
 *    (server_address_services.ts): the team Gist when `VITE_TUNNEL_DISCOVERY_URL`
 *    is set, otherwise `VITE_API_BASE_URL`.
 * 2. Attaches `Authorization: Bearer <access token>` from the stored session when
 *    `auth` is true (the default) and a session exists.
 * 3. Sets `Content-Type: application/json` only when the request has a body.
 * 4. If the server answers 401 **and a token was sent**, it assumes the access token
 *    expired. It requests a new one using the refresh token and retries the original
 *    request once. Simultaneous requests share a single refresh.
 * 5. If refreshing fails, it clears the stored session, sends the browser back to the
 *    login page (a full page reload), and throws `ApiError` with code `"session_expired"`.
 * 6. Parses the JSON response. A non-2xx status throws an `ApiError`; otherwise the
 *    parsed body is returned.
 *
 * @typeParam T - The expected shape of the successful JSON response. This is a
 * compile-time assertion only; nothing validates the body at runtime.
 *
 * @param path - Endpoint path **without** the `/api` prefix, starting with a slash
 * (e.g. `"/admin/auth/login"`).
 * @param options - Standard `fetch` options (`method`, `body`, extra `headers`, ...).
 * Pass `body` as an already-stringified JSON string, e.g. `JSON.stringify({ ... })`.
 * @param config - Behaviour switches for this function (not forwarded to `fetch`).
 * @param config.auth - Whether to send the stored access token and treat a 401 as an
 * expired session. Defaults to `true`. **Set to `false` for endpoints called without
 * a session**, such as login. Otherwise a wrong-password 401 is mistaken for an
 * expired token and the user is redirected instead of seeing the error.
 *
 * @returns The parsed JSON body of a successful (2xx) response, typed as `T`.
 *
 * @throws {ApiError} For any non-2xx response. `error.status` is the HTTP status,
 * `error.code` is the `error` string from the server (e.g. `"invalid_credentials"`,
 * `"too_many_attempts"`), falling back to `"unknown_error"`, and `error.details` is the
 * full response body (e.g. `details.retry_after`). Also thrown as `"session_expired"`
 * when a token refresh fails.
 * @throws {TypeError} When the request never reaches the server (offline, server down,
 * blocked by CORS). This is a plain `fetch` rejection, **not** an `ApiError`, so check
 * with `isApiError()` before reading `.code`.
 *
 * @example
 * Authenticated request (the default):
 * ```ts
 * export const getUsers = () => apiFetch<User[]>("/admin/users");
 * ```
 *
 * @example
 * POST with a body:
 * ```ts
 * export const suspendUser = (id: string) =>
 *   apiFetch<void>(`/admin/users/${id}/suspend`, { method: "POST" });
 * ```
 *
 * @example
 * Public endpoint, opting out of auth handling:
 * ```ts
 * export const loginAdmin = (email: string, password: string) =>
 *   apiFetch<LoginResponse>(
 *     "/admin/auth/login",
 *     { method: "POST", body: JSON.stringify({ email, password }) },
 *     { auth: false },
 *   );
 * ```
 *
 * @example
 * Handling errors in a component:
 * ```ts
 * try {
 *   await loginAdmin(email, password);
 * } catch (err) {
 *   if (!isApiError(err)) return setErrorMessage("Can't reach the server.");
 *   if (err.code === "invalid_credentials") setErrorMessage("Wrong email or password.");
 * }
 * ```
 */
export async function apiFetch<T>(
    path: string,
    options: RequestInit = {},
    { auth = true }: { auth?: boolean } = {},
): Promise<T> {
    let response = await request(path, options, auth ? loadSession()?.accessToken : undefined);

    if (response.status === 401 && auth) {
        // Use one refresh instead of firing up multiple refreshes
        refreshing ??= refreshAccessToken()
            .finally(() => {
                refreshing = null;
            });
        const newToken = await refreshing;

        if (!newToken) {
            clearSession();
            window.location.assign("/"); // Redirect back if its a new token cuz new session
            throw new ApiError(401, "session_expired");
        }
        response = await request(path, options, newToken);
    }

    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new ApiError(response.status, body.error ?? "unknown_error", body);
    return body as T;
}

/**
 * Like {@link apiFetch}, but returns the response body as a file (Blob), for
 * downloads such as a database backup. Same auth header and token refresh.
 */
export async function apiDownload(path: string): Promise<Blob> {
    let response = await request(path, { method: "GET" }, loadSession()?.accessToken);
    if (response.status === 401) {
        refreshing ??= refreshAccessToken().finally(() => {
            refreshing = null;
        });
        const newToken = await refreshing;
        if (!newToken) {
            clearSession();
            window.location.assign("/");
            throw new ApiError(401, "session_expired");
        }
        response = await request(path, { method: "GET" }, newToken);
    }
    if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new ApiError(response.status, body.error ?? "unknown_error", body);
    }
    return response.blob();
}

async function refreshAccessToken(): Promise<string | null> {
    const session = loadSession();
    if (!session) return null;

    const res = await request("/auth/refresh", { method: "POST" }, session.refreshToken);
    if (!res.ok) return null;

    const { access_token } = await res.json();
    saveSession({ ...session, accessToken: access_token });
    return access_token;
}