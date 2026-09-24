import AsyncStorage from '@react-native-async-storage/async-storage';
import { addSignOutListener, getSession, isSessionRemembered } from '../auth/session';

/**
 * The last answer the server gave to each GET, so every screen can still show
 * the user's data when the server can't be reached (see getJson in apiClient.ts).
 *
 * Entries are kept per user, so one account never sees another's data on a
 * shared phone. They go to disk only for a "Remember me" session -- the same
 * promise the checkbox makes about the session itself; otherwise they live in
 * memory for as long as the app is open. Signing out wipes them.
 */

const PREFIX = 'beanchilling.cache'

export type CachedResponse = {
    body: unknown
    /** When the server sent it (ms since epoch). */
    savedAt: number
}

const memory = new Map<string, CachedResponse>()

addSignOutListener((userId) => {
    clearCachedResponses(userId)
})

function currentUserId(): number | null {
    return getSession()?.user.user_id ?? null
}

function entryKey(userId: number, path: string): string {
    return `${PREFIX}.${userId}.${path}`
}

/** Paths saved on disk for a user, so signing out can remove every entry. */
function indexKey(userId: number): string {
    return `${PREFIX}.${userId}.__index`
}

// Index updates are read-modify-write; chained so concurrent saves don't
// overwrite each other's additions.
let indexWrites: Promise<void> = Promise.resolve()

function addToIndex(userId: number, path: string): Promise<void> {
    indexWrites = indexWrites.then(async () => {
        const raw = await AsyncStorage.getItem(indexKey(userId))
        const paths: string[] = raw ? JSON.parse(raw) : []
        if (paths.includes(path)) return
        paths.push(path)
        await AsyncStorage.setItem(indexKey(userId), JSON.stringify(paths))
    }).catch(() => {})
    return indexWrites
}

/** Stores the server's answer for `path`. Never throws: a cache is best effort. */
export function saveResponse(path: string, body: unknown): void {
    const userId = currentUserId()
    if (userId === null) return

    const key = entryKey(userId, path)
    const entry: CachedResponse = { body, savedAt: Date.now() }
    memory.set(key, entry)

    if (!isSessionRemembered()) return
    AsyncStorage.setItem(key, JSON.stringify(entry))
        .then(() => addToIndex(userId, path))
        .catch(() => {})
}

/** The last answer saved for `path`, or null when there is none. */
export async function readResponse(path: string): Promise<CachedResponse | null> {
    const userId = currentUserId()
    if (userId === null) return null

    const key = entryKey(userId, path)
    const inMemory = memory.get(key)
    if (inMemory) return inMemory

    try {
        const raw = await AsyncStorage.getItem(key)
        if (!raw) return null
        const entry = JSON.parse(raw) as CachedResponse
        memory.set(key, entry)
        return entry
    } catch {
        return null
    }
}

/** Forgets everything saved for a user, in memory and on disk. */
export async function clearCachedResponses(userId: number): Promise<void> {
    const prefix = `${PREFIX}.${userId}.`
    for (const key of [...memory.keys()]) {
        if (key.startsWith(prefix)) memory.delete(key)
    }

    try {
        await indexWrites
        const raw = await AsyncStorage.getItem(indexKey(userId))
        const paths: string[] = raw ? JSON.parse(raw) : []
        await Promise.all(paths.map((path) => AsyncStorage.removeItem(entryKey(userId, path))))
        await AsyncStorage.removeItem(indexKey(userId))
    } catch {
        // Nothing more to do; stale entries are only ever read by this same user.
    }
}
