import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSession } from '../auth/session';
import { HarvestRecordWriteDto } from '../../types/HarvestTypes';

/**
 * Changes made while the server couldn't be reached, waiting to be sent.
 *
 * Saving a harvest or a tree offline adds an entry here instead of failing;
 * sync.ts sends them, oldest first, once the server answers again. Until then
 * the screens show them (pendingOverlay.ts), marked as waiting to sync.
 *
 * Unlike the response cache, the outbox is always kept on disk, and signing
 * out doesn't wipe it: it holds work that exists nowhere else yet, so an app
 * restart, an expired session or a sign-out must not lose it. It's kept per
 * user, never shown to another account, and sent the next time the same
 * person is signed in.
 */

import type { LeafAttribute } from '../../constants/leafAttributes'

const PREFIX = 'beanchilling.outbox'

/** The tree fields the API takes (CoffeeTreeWriteSchema), minus photo paths. */
export type TreeWriteBody = {
    name: string
    type: 'arabica' | 'robusta'
    date_planted: string | null
    /** The day the tree was documented (paper 2.3): the phone's date when it
     * was recorded, or the owner's correction on Edit tree. */
    date_documented?: string
    lat: number
    lng: number
    /** Best-effort -- the reverse-geocode lookup needs network, so a tree
     * added while offline has none until sync.ts looks it up on upload. */
    address?: string
    leaf_attributes?: LeafAttribute[]
    /** "More tree details"; null clears a value */
    height_cm?: number | null
    canopy_cm?: number | null
    vigor?: 'low' | 'medium' | 'high' | null
    first_flowering_months?: number | null
    first_fruiting_months?: number | null
    yield_per_tree_kg?: number | null
    notes?: string | null
    /** Trees to confirm: the AI's Arabica share and whether the owner confirmed the variety */
    ai_arabica_pct?: number | null
    variety_confirmed?: boolean
}

export type VarietySuggestion = {
    variety: 'arabica' | 'robusta'
    confidence: number
    /** False when the server's check thinks the leaf photo isn't a leaf. */
    looksLikeLeaf?: boolean
}

export type OutboxChange =
    | { kind: 'harvest.create'; body: HarvestRecordWriteDto; farmName: string }
    | { kind: 'harvest.update'; harvestId: string; body: HarvestRecordWriteDto; farmName: string }
    | { kind: 'harvest.delete'; harvestId: string; harvestDate: string; farmName: string }
    | {
        kind: 'tree.create'
        farmId: string
        farmName: string
        body: TreeWriteBody
        /** Photo files copied into the app's own storage (see photoFiles.ts). */
        treePhoto?: string
        leafPhoto?: string
        /** Filled in once online: the classifier's guess from the leaf photo. */
        suggestion?: VarietySuggestion
        /** Set when the farmer has confirmed or corrected the variety (Objective 3). */
        varietyConfirmed: boolean
    }
    | {
        kind: 'tree.update'
        farmId: string
        treeId: string
        body: TreeWriteBody
        treePhoto?: string
        leafPhoto?: string
    }
    | { kind: 'tree.delete'; farmId: string; treeId: string; name: string }

/**
 * - pending: will be sent on the next sync.
 * - awaiting-confirmation: a tree whose variety the farmer still has to
 *   confirm now that the leaf photo has been classified.
 * - needs-attention: the server turned it down; `problem` says why. It stays
 *   until the user discards it, rather than being silently dropped.
 */
export type OutboxStatus = 'pending' | 'awaiting-confirmation' | 'needs-attention'

export type OutboxEntry = OutboxChange & {
    id: string
    createdAt: number
    status: OutboxStatus
    problem?: string
}

/** Records created offline get this id until the server assigns a real one. */
export const LOCAL_ID_PREFIX = 'local-'

export function isLocalId(id: string | number | undefined | null): boolean {
    return typeof id === 'string' && id.startsWith(LOCAL_ID_PREFIX)
}

export function localIdOf(entry: OutboxEntry): string {
    return `${LOCAL_ID_PREFIX}${entry.id}`
}

const loaded = new Map<number, OutboxEntry[]>()
const listeners = new Set<() => void>()
// Every write is read-modify-write on one key, so they're chained
let writes: Promise<void> = Promise.resolve()

function currentUserId(): number | null {
    return getSession()?.user.user_id ?? null
}

function storageKey(userId: number): string {
    return `${PREFIX}.${userId}`
}

async function entriesFor(userId: number): Promise<OutboxEntry[]> {
    const cached = loaded.get(userId)
    if (cached) return cached
    try {
        const raw = await AsyncStorage.getItem(storageKey(userId))
        const entries = raw ? (JSON.parse(raw) as OutboxEntry[]) : []
        loaded.set(userId, entries)
        return entries
    } catch {
        return []
    }
}

function notify(): void {
    listeners.forEach((listener) => listener())
}

function mutate(userId: number, change: (entries: OutboxEntry[]) => OutboxEntry[]): Promise<void> {
    writes = writes.then(async () => {
        const next = change([...(await entriesFor(userId))])
        loaded.set(userId, next)
        await AsyncStorage.setItem(storageKey(userId), JSON.stringify(next))
    }).catch(() => {})
    return writes.then(notify)
}

function newId(): string {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

/** The signed-in user's outbox, oldest first. Empty when nobody is signed in. */
export async function getOutbox(): Promise<OutboxEntry[]> {
    const userId = currentUserId()
    if (userId === null) return []
    await writes
    return [...(await entriesFor(userId))]
}

/** Adds a change for the signed-in user and returns the stored entry. */
export async function enqueue(change: OutboxChange): Promise<OutboxEntry> {
    const userId = currentUserId()
    if (userId === null) throw new Error('Not signed in')

    const entry: OutboxEntry = { ...change, id: newId(), createdAt: Date.now(), status: 'pending' }
    await mutate(userId, (entries) => [...entries, entry])
    return entry
}

export async function updateEntry(id: string, patch: Partial<OutboxEntry>): Promise<void> {
    const userId = currentUserId()
    if (userId === null) return
    await mutate(userId, (entries) =>
        entries.map((entry) => (entry.id === id ? ({ ...entry, ...patch } as OutboxEntry) : entry)),
    )
}

/** Drops an entry: sent, or discarded by the user. */
export async function removeEntry(id: string): Promise<void> {
    const userId = currentUserId()
    if (userId === null) return
    await mutate(userId, (entries) => entries.filter((entry) => entry.id !== id))
}

/**
 * Tells every view to re-read the outbox -- e.g. once someone signs in, whose
 * saved changes nothing on screen has asked about yet.
 */
export function announceOutbox(): void {
    notify()
}

/** Calls `listener` whenever the outbox changes; returns the unsubscribe. */
export function subscribeOutbox(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}
