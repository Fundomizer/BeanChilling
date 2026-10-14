import { env } from "@/config/env.ts";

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
 * Base fetch functon. Wrap this in whatever resource fetching function you need.
 * @param path The path to the endpoint
 * @param options Endpoint fetch parameters 
 * @returns 
 */
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
    // console.log("API base URL: ", env.apiBaseUrl)
    const response = await fetch(`${env.apiBaseUrl}/api${path}`, {
        ...options,
        headers: { "Content-Type": "application/json", ...options.headers },
    });

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new ApiError(response.status, body.error ?? "unknown_error", body);
    }
    return body as T;
}

/**
 * Guard check for checking the returned API error.
 * @param err Error received from the server
 * @returns 
 */
export function isApiError(err: unknown): err is ApiError {
    return err instanceof ApiError || (err instanceof Error && err.name === "ApiError");
}