/**
 * Whether the backend can be reached right now -- not whether the phone has a
 * network. A phone on Wi-Fi with the home server down is just as offline as one
 * in the field with no signal, and the app has to behave the same way in both.
 *
 * Every request reports its outcome here (see apiClient.ts), so there is no
 * separate polling while things work. Once a request fails to reach the server,
 * a light probe runs every PROBE_INTERVAL_MS until one gets through, so the app
 * notices the server coming back even if the user doesn't touch anything.
 */

export type Connectivity = 'online' | 'offline'

const PROBE_INTERVAL_MS = 15_000

let state: Connectivity = 'online'
const listeners = new Set<(state: Connectivity) => void>()
let probe: (() => Promise<unknown>) | null = null
let probeTimer: ReturnType<typeof setInterval> | null = null

export function getConnectivity(): Connectivity {
    return state
}

/** Calls `listener` on every change; returns the unsubscribe function. */
export function subscribeConnectivity(listener: (state: Connectivity) => void): () => void {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

function setState(next: Connectivity): void {
    if (next === state) return
    state = next
    listeners.forEach((listener) => listener(next))
}

/** A request got an answer from the server (any answer, even an error). */
export function reportReachable(): void {
    stopProbing()
    setState('online')
}

/** A request could not reach the server at all. */
export function reportUnreachable(): void {
    setState('offline')
    startProbing()
}

/**
 * The request the probe sends. Registered by apiClient.ts rather than imported
 * here, so this file doesn't depend on the client that depends on it.
 */
export function setReachabilityProbe(request: () => Promise<unknown>): void {
    probe = request
}

/** Tries the server once, now -- e.g. from the banner's Retry. */
export function checkConnectionNow(): Promise<void> {
    if (!probe) return Promise.resolve()
    // The outcome is reported by the request itself; a failure just means
    // still offline, which the state already says.
    return probe().then(
        () => undefined,
        () => undefined,
    )
}

function startProbing(): void {
    if (probeTimer || !probe) return
    probeTimer = setInterval(() => {
        checkConnectionNow()
    }, PROBE_INTERVAL_MS)
}

function stopProbing(): void {
    if (!probeTimer) return
    clearInterval(probeTimer)
    probeTimer = null
}
