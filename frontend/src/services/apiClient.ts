import { API_BASE_LOCAL } from '../utils/loadEnv';
import { getEffectiveApiBase, isUserChosenOverride, setApiBaseOverride } from './apiBaseOverride';
import { fetchServerId, getKnownServerId } from './serverIdentity';
import { expireSession, getAccessToken, getSession, setAccessToken } from './auth/session';
import { discoverApiBase } from './discovery';
import { checkConnectionNow, getConnectivity, reportReachable, reportUnreachable, setReachabilityProbe } from './offline/connectivity';
import { readResponse, saveResponse } from './offline/responseCache';
import { getOutbox } from './offline/outbox';
import { applyPending } from './offline/pendingOverlay';

/**
 * No server answered: no network, a timeout, or the tunnel's origin is down.
 * Distinct from ApiError, where the server did answer, just not with success.
 */
export class ServerUnreachableError extends Error {
    constructor(path: string) {
        super(`Couldn't reach the server for ${path}`)
        this.name = 'ServerUnreachableError'
    }
}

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
 * A request that fails at once, without a timeout, is usually one the phone
 * dropped while switching networks (Wi-Fi to mobile data and back), not a
 * server that's down. It's tried once more after this pause before the app
 * says it's offline, so one dropped request doesn't put the whole app in
 * offline mode until the next probe. Reads only (GET, and the health probe).
 */
const NETWORK_DROP_RETRY_MS = 1500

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
    // One signal for both reasons to stop: the timeout, and the caller's own
    // (a screen unmounting). Passing only the caller's used to drop the timeout
    // for every screen load, so a dead server hung them instead of failing.
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    const callerSignal = init.signal
    const forwardAbort = () => controller.abort()
    if (callerSignal?.aborted) controller.abort()
    callerSignal?.addEventListener('abort', forwardAbort)
    try {
        return await fetch(url, { ...init, signal: controller.signal })
    } finally {
        clearTimeout(timeout)
        callerSignal?.removeEventListener('abort', forwardAbort)
    }
}

/**
 * fetch's own "Network request failed": the connection broke before any
 * answer. Not our timeout (an AbortError) and not a tunnel error page.
 */
function isNetworkDrop(err: unknown): boolean {
    return err instanceof TypeError
}

function isRead(init: RequestInit): boolean {
    const method = (init.method ?? 'GET').toUpperCase()
    return method === 'GET' || method === 'HEAD'
}

/** The caller cancelled on purpose -- not a sign that the server is down. */
function cancelledByCaller(init: RequestInit): boolean {
    return init.signal?.aborted === true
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
    // Offline, reads are served from the phone without touching the network,
    // so a pull-to-refresh or a new server address would otherwise change
    // nothing -- check the server straight away instead.
    if (getConnectivity() === 'offline') checkConnectionNow()
}

/**
 * Whether a newly discovered address may replace the one in use. It must be
 * the same server at a new address: adopting a different backend would swap
 * accounts and data under the user.
 *
 * When the app has never learned its server's id (a first launch while the
 * server is down, or a server that reports none yet) it can't tell, so it
 * follows only if the current address wasn't typed by the user. An address
 * the app saved itself from an earlier discovery must stay replaceable --
 * otherwise a phone whose server moved before it learned an id could never
 * find it again, and Server Connection is only reachable once signed in.
 */
async function isSameServer(discovered: string): Promise<boolean> {
    const known = getKnownServerId()
    if (known) return (await fetchServerId(discovered)) === known
    return !isUserChosenOverride()
}

/**
 * Tries `preferredBase` first, falling back to the other configured base
 * (API_BASE_LOCAL, when set) on a network failure, a timeout, or one of
 * Cloudflare's "origin unreachable" error pages -- so the app keeps working
 * over the home-server tunnel when it's up and drops back to the local
 * LAN/USB backend when it isn't, without every caller needing to know which
 * one is actually live.
 *
 * When neither answers it throws ServerUnreachableError, and either way it
 * tells connectivity.ts, which drives the offline banner.
 */
async function fetchWithFallback(path: string, init: RequestInit): Promise<Response> {
    const first = preferredBase
    const second = otherBase(first)

    const attempt = async (base: string): Promise<Response> => {
        const response = await fetchWithTimeout(`${base}${path}`, init)
        if (TUNNEL_DOWN_STATUS_CODES.has(response.status)) throw new ServerUnreachableError(path)
        return response
    }

    const bases = second ? [first, second] : [first]
    // Only reads are tried again. A write whose answer was lost may already
    // have been saved, and sending it twice would add a second tree or harvest.
    let onlyDropped = isRead(init)

    for (const retry of [false, true]) {
        // Retried only when every failure was quick: a timeout has already
        // waited long enough, and waiting again would only make it worse
        if (retry) {
            if (!onlyDropped) break
            await new Promise((resolve) => setTimeout(resolve, NETWORK_DROP_RETRY_MS))
            if (cancelledByCaller(init)) throw new ServerUnreachableError(path)
        }

        for (const base of bases) {
            try {
                const response = await attempt(base)
                preferredBase = base
                reportReachable()
                return response
            } catch (err) {
                if (cancelledByCaller(init)) throw err
                if (!isNetworkDrop(err)) onlyDropped = false
            }
        }
    }

    // Both known addresses failed -- see if the home server has published a
    // newer one since (services/discovery.ts). Last resort, not tried on
    // every request: only once the usual fallback chain is already exhausted.
    if (!cancelledByCaller(init)) {
        const discovered = await discoverApiBase()
        if (discovered && discovered !== first && discovered !== second && (await isSameServer(discovered))) {
            try {
                const response = await attempt(discovered)
                preferredBase = discovered
                await setApiBaseOverride(discovered, 'discovery')
                reportReachable()
                return response
            } catch (err) {
                if (cancelledByCaller(init)) throw err
            }
        }
    }

    reportUnreachable()
    throw new ServerUnreachableError(path)
}

// While offline, connectivity.ts retries with this until the server answers.
// Any answer counts, even a 404 from a server older than /api/health.
setReachabilityProbe(() => fetchWithFallback('/api/health', { method: 'GET' }))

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
    // 422 is how the server answers a token it can't read at all (signed with
    // an old key, say): same as an expired one, refresh or go back to sign in.
    // It used to be shown as "Couldn't load your farms" (QA 2026-11-08, finding 2).
    if ((response.status !== 401 && response.status !== 422) || !getSession()) return response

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
 *
 * Each successful answer is saved on the phone (offline/responseCache.ts), and
 * when the server can't be reached the saved one is returned instead, so every
 * screen still shows the user's data offline. Only an unreachable server falls
 * back: a real error from the server (a 404, say) is still an error.
 */
export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
    // Changes saved offline but not uploaded yet are laid over every answer,
    // live or saved, so they show up wherever the record would (pendingOverlay.ts)
    return withPending(path, await fetchJson<T>(path, signal))
}

async function withPending<T>(path: string, body: T): Promise<T> {
    return applyPending(path, body, await getOutbox()) as T
}

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
    // Already known to be offline: answer from the phone at once rather than
    // making every screen sit through a timeout first. connectivity.ts keeps
    // probing, and screens reload by themselves once it is back.
    if (getConnectivity() === 'offline') {
        const saved = await readResponse(path)
        if (saved) return saved.body as T
    }

    let response: Response
    try {
        response = await authedFetch(path, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal,
        })
    } catch (err) {
        if (!(err instanceof ServerUnreachableError)) throw err
        const saved = await readResponse(path)
        if (!saved) throw err
        return saved.body as T
    }

    if (!response.ok) {
        throw new ApiError(`Request to ${path} failed`, response.status)
    }

    const body = (await response.json()) as T
    saveResponse(path, body)
    return body
}

/**
 * JSON write helper for POST, PATCH and DELETE.
 *
 * Returns the parsed body when the server sends one, so callers that need the
 * created record can use it and the rest can ignore it.
 */
export async function sendJson<T>(
    path: string,
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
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
