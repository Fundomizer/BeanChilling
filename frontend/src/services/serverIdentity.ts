import AsyncStorage from '@react-native-async-storage/async-storage';
import { getEffectiveApiBase } from './apiBaseOverride';

/**
 * Which backend the app has been talking to, by the `server_id` its
 * `GET /api/health` reports (derived from its login-signing secret, so equal
 * ids mean the servers honour each other's sessions).
 *
 * Why it exists: when the saved address stops answering, discovery.ts can find
 * the home server's new tunnel address. That is only right if it is the *same*
 * server at a new address -- a different backend has different accounts and
 * data, and silently switching to it signs the user out or, worse, files their
 * queued changes under someone else. The id is how the app tells those apart.
 */
const STORAGE_KEY = 'beanchilling.serverId'
const HEALTH_TIMEOUT_MS = 6000

let knownServerId: string | null = null

export function getKnownServerId(): string | null {
    return knownServerId
}

export async function setKnownServerId(id: string | null): Promise<void> {
    knownServerId = id
    if (id) await AsyncStorage.setItem(STORAGE_KEY, id)
    else await AsyncStorage.removeItem(STORAGE_KEY)
}

/** Loads the remembered id into memory on app startup. */
export async function restoreKnownServerId(): Promise<void> {
    knownServerId = await AsyncStorage.getItem(STORAGE_KEY)
}

/**
 * The id the server at `base` reports, or null when it can't be read: nothing
 * answers, or it is an older server whose health check names no id. Uses a
 * plain fetch, not apiClient's fallback chain, so it can only ever ask `base`.
 */
export async function fetchServerId(base: string): Promise<string | null> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS)
    try {
        const response = await fetch(`${base}/api/health`, { signal: controller.signal })
        if (!response.ok) return null
        const body = (await response.json()) as { server_id?: unknown }
        return typeof body.server_id === 'string' && body.server_id ? body.server_id : null
    } catch {
        return null
    } finally {
        clearTimeout(timeout)
    }
}

/**
 * Remembers the id of the server the app is currently pointed at.
 *
 * Called at startup and again, with `replace`, whenever the user picks a new
 * address on purpose -- that is a decision to use a different server, so the
 * old id no longer applies.
 *
 * At startup it re-reads the id even when one is remembered: the address in
 * use is the ground truth, and the id only exists to vouch for a *different*
 * address later. If the server's secrets change (a rebuilt machine, a lost
 * .env.local) its id changes with them, and an old id would make the app
 * refuse to follow it to a new address -- at the very moment everyone has been
 * signed out. When the server doesn't answer, what was remembered is kept.
 */
export async function learnServerId(options: { replace?: boolean } = {}): Promise<void> {
    if (options.replace) await setKnownServerId(null)
    const id = await fetchServerId(getEffectiveApiBase())
    if (id) await setKnownServerId(id)
}
