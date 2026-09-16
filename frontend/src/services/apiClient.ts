import { API_BASE } from '../utils/loadEnv';

export class ApiError extends Error {
    readonly status: number

    constructor(message: string, status: number) {
        super(message)
        this.name = 'ApiError'
        this.status = status
    }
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
        headers: { Accept: 'application/json' },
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
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
    })

    if (!response.ok) {
        throw new ApiError(`Request to ${path} failed`, response.status)
    }

    // 204 and empty bodies are normal for DELETE
    const text = await response.text()
    return text ? (JSON.parse(text) as T) : null
}
