import { API_BASE } from '../utils/loadEnv';
import { getAccessToken } from './auth/session';

export class ApiError extends Error {
    readonly status: number
    /** The parsed JSON error body, when the server sent one (e.g.
     * `{ error: "email_already_registered" }`). Callers that need to show a
     * specific message -- not just "something went wrong" -- read this. */
    readonly body: unknown

    constructor(message: string, status: number, body: unknown = undefined) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.body = body
    }
}

/**
 * Bearer header for the signed-in user, when there is one. Spread into a
 * request's headers -- omitted entirely (not sent as "Bearer null") when
 * there's no session, so an unauthenticated request still reaches routes
 * that don't require one.
 */
function authHeaders(): Record<string, string> {
    const token = getAccessToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
}

/**
 * Minimal JSON GET helper.
 *
 * Every service goes through here so the base URL, headers and error shape are
 * defined in exactly one place.
 */
export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
        method: 'GET',
        headers: { Accept: 'application/json', ...authHeaders() },
        signal,
    })

    if (!response.ok) {
        throw new ApiError(`Request to ${path} failed`, response.status)
    }

    return (await response.json()) as T
}

/**
 * JSON write helper for POST, PATCH and DELETE.
 *
 * Returns the parsed body when the server sends one, so callers that need the
 * created record can use it and the rest can ignore it.
 */
export async function sendJson<T>(
    path: string,
    method: 'POST' | 'PATCH' | 'DELETE',
    body?: unknown,
): Promise<T | null> {
    const response = await fetch(`${API_BASE}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...authHeaders() },
        body: body === undefined ? undefined : JSON.stringify(body),
    })

    if (!response.ok) {
        throw new ApiError(`Request to ${path} failed`, response.status)
    }

    // 204 and empty bodies are normal for DELETE
    const text = await response.text()
    return text ? (JSON.parse(text) as T) : null
}

/**
 * Minimal JSON POST helper, mirroring getJson. Used by auth (register/login)
 * for now; not authenticated -- it doesn't attach a bearer token, since
 * neither of those calls has one yet.
 */
export async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
    })

    const responseBody = await response.json().catch(() => undefined)

    if (!response.ok) {
        throw new ApiError(`Request to ${path} failed`, response.status, responseBody)
    }

    return responseBody as T
}
