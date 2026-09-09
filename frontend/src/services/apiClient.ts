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
