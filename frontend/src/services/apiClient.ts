import { API_BASE_LOCAL } from '../utils/loadEnv';
import { getEffectiveApiBase } from './apiBaseOverride';
import { expireSession, getAccessToken, getSession, setAccessToken } from './auth/session';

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

const REQUEST_TIMEOUT_MS = 6000

/**
 * Cloudflare's own edge error pages when a tunnel's origin (the home
 * server's `cloudflared` process, or the Flask backend behind it) is down --
 * distinct from a real 502/504 the app itself might return, but the app has
 * no other 5xx routes that return these specific codes, so treating them as
 * "server unreachable" doesn't cost us a legitimate error path.
 */
const TUNNEL_DOWN_STATUS_CODES = new Set([502, 504, 521, 522, 523, 525, 530])

/**
 * Whichever base last worked, tried first on the next call. Starts at
 * getEffectiveApiBase() (the home-server tunnel, or an in-app override --
 * see apiBaseOverride.ts) so that's always the first thing a fresh app
 * launch tries; if a call has to fall back to API_BASE_LOCAL, later calls try
 * that one first instead, so a dead tunnel doesn't add a timeout's worth of
 * delay to every single request for the rest of the session -- it
 * self-corrects back to the primary the next time that one starts responding.
 */
let preferredBase = getEffectiveApiBase()

function otherBase(base: string): string {
    return base === getEffectiveApiBase() ? API_BASE_LOCAL : getEffectiveApiBase()
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    try {
        return await fetch(url, { ...init, signal: init.signal ?? controller.signal })
    } finally {
        clearTimeout(timeout)
    }
}

/**
 * Forces the next request to try the primary base (getEffectiveApiBase() --
 * the home-server tunnel, or an in-app override) first, instead of whichever
 * base last worked. Safe to call anytime -- if it's still down, the very next
 * request just falls back to API_BASE_LOCAL again as usual. Exposed so a
 * manual pull-to-refresh can double as "check whether the home server is
 * back" instead of only recovering passively, and so ServerConnectionScreen
 * can apply a freshly-saved override immediately, without an app restart.
 */
export function retryPreferredBase(): void {
    preferredBase = getEffectiveApiBase()
}

/**
 * Tries `preferredBase` first, falling back to the other configured base
 * (API_BASE_LOCAL, when set) on a network failure, a timeout, or one of
 * Cloudflare's "origin unreachable" error pages -- so the app keeps working
 * over the home-server tunnel when it's up and drops back to the local
 * LAN/USB backend when it isn't, without every caller needing to know which
 * one is actually live.
 */
async function fetchWithFallback(path: string, init: RequestInit): Promise<Response> {
    const first = preferredBase
    const second = otherBase(first)

    try {
        const response = await fetchWithTimeout(`${first}${path}`, init)
        if (!TUNNEL_DOWN_STATUS_CODES.has(response.status)) return response
        if (!second) return response
    } catch (err) {
        if (!second) throw err
    }

    const response = await fetchWithTimeout(`${second}${path}`, init)
    if (!TUNNEL_DOWN_STATUS_CODES.has(response.status)) preferredBase = second
    return response
}

/** A refresh in flight, shared so a burst of expired requests only refreshes once. */
let refreshInFlight: Promise<'refreshed' | 'rejected' | 'unavailable'> | null = null

/**
 * Trades the stored refresh token for a new access token.
 *
 * 'rejected' means the server refused the refresh token itself (expired or
 * invalid), so the session is dead. 'unavailable' means we couldn't find out
 * (no network, server error) -- the session may be perfectly fine, so the
 * caller must not sign the user out over it.
 */
function refreshAccessToken(): Promise<'refreshed' | 'rejected' | 'unavailable'> {
    if (refreshInFlight) return refreshInFlight

    const refreshToken = getSession()?.refreshToken
    if (!refreshToken) return Promise.resolve('rejected')

    refreshInFlight = (async () => {
        try {
            const response = await fetchWithFallback('/api/auth/refresh', {
                method: 'POST',
                headers: { Accept: 'application/json', Authorization: `Bearer ${refreshToken}` },
            })

            if (response.status === 401 || response.status === 422) return 'rejected' as const
            if (!response.ok) return 'unavailable' as const

            const body = (await response.json()) as { access_token: string }
            await setAccessToken(body.access_token)
            return 'refreshed' as const
        } catch {
            return 'unavailable' as const
        } finally {
            refreshInFlight = null
        }
    })()

    return refreshInFlight
}

/**
 * fetch() for authenticated calls. When the server answers 401 to a request
 * that carried a session -- the access token has expired -- it refreshes the
 * token once and replays the request, so the caller never sees the expiry. If
 * the refresh token is rejected too, the session is expired and the user is
 * returned to Login.
 */
async function authedFetch(path: string, init: RequestInit): Promise<Response> {
    const send = () =>
        fetchWithFallback(path, {
            ...init,
            headers: { ...(init.headers as Record<string, string>), ...authHeaders() },
        })

    const response = await send()
    if (response.status !== 401 || !getSession()) return response

    const outcome = await refreshAccessToken()
    if (outcome === 'refreshed') return send()
    if (outcome === 'rejected') expireSession()
    return response
}

/**
 * Minimal JSON GET helper.
 *
 * Every service goes through here so the base URL, headers and error shape are
 * defined in exactly one place.
 */
export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
    const response = await authedFetch(path, {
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
    const response = await authedFetch(path, {
        method,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
    })

    if (!response.ok) {
        // Carry the server's reason along (e.g. which emails on a farm aren't
        // roasters) so a form can show it, as postJson/postForm already do.
        const errorBody = await response.json().catch(() => undefined)
        throw new ApiError(`Request to ${path} failed`, response.status, errorBody)
    }

    // 204 and empty bodies are normal for DELETE
    const text = await response.text()
    return text ? (JSON.parse(text) as T) : null
}

/**
 * Multipart POST for uploading a file (a leaf photo) instead of JSON. Same
 * auth and token-refresh behaviour as the JSON helpers; no Content-Type is
 * set so fetch can add the multipart boundary itself.
 */
export async function postForm<T>(path: string, form: FormData): Promise<T> {
    const response = await authedFetch(path, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: form,
    })

    const responseBody = await response.json().catch(() => undefined)

    if (!response.ok) {
        throw new ApiError(`Request to ${path} failed`, response.status, responseBody)
    }

    return responseBody as T
}

/**
 * Minimal JSON POST helper, mirroring getJson. Used by auth (register/login)
 * for now; not authenticated -- it doesn't attach a bearer token, since
 * neither of those calls has one yet.
 */
export async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
    const response = await fetchWithFallback(path, {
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
