import { ApiError, sendJson, ServerUnreachableError } from '../apiClient';
import { uploadTreePhoto } from '../photos/photoStorage';
import { classifyLeaf } from '../scanner/classifyLeaf';
import { getAddressForCoordinates } from '../gis/geocoding';
import { describeApiError } from '../../utils/apiErrorMessage';
import { getConnectivity, subscribeConnectivity } from './connectivity';
import { announceOutbox, getOutbox, localIdOf, OutboxEntry, removeEntry, TreeWriteBody, updateEntry } from './outbox';
import { deletePhotoFiles, fileUri } from './photoFiles';

/**
 * Sends the outbox, oldest first, whenever the server can be reached: when the
 * app starts, when the connection comes back, and after anything is queued.
 *
 * Each entry ends one of three ways:
 * - it reaches the server and leaves the outbox;
 * - the server can't be reached, or has a problem of its own (5xx) -- the
 *   sync stops there and tries again later, keeping the order;
 * - the server turns it down (a 4xx, e.g. a validation error) -- it's marked
 *   "needs attention" with the server's reason and stays until the user
 *   discards it, and the sync carries on with the next one.
 *
 * A tree added offline also waits for the farmer: its leaf photo is classified
 * first, and it's only uploaded once they've confirmed or corrected the
 * suggested variety (Objective 3), which the Pending Changes screen asks for.
 */

type Outcome = 'done' | 'stop' | 'next'

let running: Promise<void> | null = null
let again = false

/** Runs one sync pass; a call during a pass schedules one more after it. */
export function syncOutbox(): Promise<void> {
    if (running) {
        again = true
        return running
    }
    running = (async () => {
        do {
            again = false
            await syncPass()
        } while (again)
    })().finally(() => {
        running = null
    })
    return running
}

async function syncPass(): Promise<void> {
    if (getConnectivity() === 'offline') return

    for (const entry of await getOutbox()) {
        if (entry.status !== 'pending') continue

        const outcome = await syncEntry(entry)
        if (outcome === 'stop') return
    }
}

async function syncEntry(entry: OutboxEntry): Promise<Outcome> {
    try {
        switch (entry.kind) {
            case 'harvest.create':
                await sendJson('/api/harvests', 'POST', entry.body)
                break
            case 'harvest.update':
                // Latest edit wins: the server keeps whichever edit was *made*
                // last, so an offline edit says when it was made (createdAt),
                // not when it finally uploaded.
                await sendJson(`/api/harvests/${entry.harvestId}`, 'PATCH', { ...entry.body, edited_at: editedAt(entry) })
                break
            case 'harvest.delete':
                try {
                    await sendJson(`/api/harvests/${entry.harvestId}`, 'DELETE')
                } catch (cause) {
                    // Already gone is what a delete wanted anyway
                    if (!(cause instanceof ApiError && cause.status === 404)) throw cause
                }
                break
            case 'tree.create':
                if (!entry.varietyConfirmed) return await suggestVariety(entry)
                await sendJson(`/api/farms/${entry.farmId}/coffee-trees`, 'POST', {
                    ...(await withAddress(entry.body)),
                    ...(await uploadPhotos(entry.farmId, entry.treePhoto, entry.leafPhoto)),
                })
                break
            case 'tree.update':
                await sendJson(`/api/farms/${entry.farmId}/coffee-trees/${entry.treeId}`, 'PATCH', {
                    ...entry.body,
                    edited_at: editedAt(entry),
                    ...(await uploadPhotos(entry.farmId, entry.treePhoto, entry.leafPhoto)),
                })
                break
            case 'tree.delete':
                try {
                    await sendJson(`/api/farms/${entry.farmId}/coffee-trees/${entry.treeId}`, 'DELETE')
                } catch (cause) {
                    // Already gone is what a delete wanted anyway
                    if (!(cause instanceof ApiError && cause.status === 404)) throw cause
                }
                break
        }
    } catch (cause) {
        return failed(entry, cause)
    }

    await removeEntry(entry.id)
    await deletePhotoFiles(entry)
    return 'done'
}

/** When the farmer made the change, as the server's `edited_at` (ISO, UTC). */
function editedAt(entry: OutboxEntry): string {
    return new Date(entry.createdAt).toISOString()
}

/** Classifies an offline tree's leaf photo, then waits for the farmer to confirm. */
async function suggestVariety(entry: OutboxEntry & { kind: 'tree.create' }): Promise<Outcome> {
    let suggestion = entry.suggestion
    if (!suggestion && entry.leafPhoto) {
        try {
            const result = await classifyLeaf(fileUri(entry.leafPhoto))
            suggestion = {
                variety: result.variety,
                confidence: result.confidence,
                looksLikeLeaf: result.plausible_leaf,
            }
        } catch (cause) {
            if (cause instanceof ServerUnreachableError) return 'stop'
            // No suggestion then -- the farmer still confirms the variety by hand
        }
    }
    await updateEntry(entry.id, { status: 'awaiting-confirmation', suggestion })
    return 'next'
}

/**
 * A tree added offline couldn't look up its address (that needs network), so
 * it's looked up now from the GPS coordinates it saved. Still best-effort: if
 * the lookup fails the tree uploads without one rather than waiting.
 */
async function withAddress(body: TreeWriteBody): Promise<TreeWriteBody> {
    if (body.address) return body
    const address = await getAddressForCoordinates([body.lng, body.lat]).catch(() => null)
    return address ? { ...body, address } : body
}

/** Uploads photos taken offline and returns the paths to send with the tree. */
async function uploadPhotos(farmId: string, treePhoto?: string, leafPhoto?: string) {
    const paths: { tree_photo_path?: string; leaf_photo_path?: string } = {}
    if (treePhoto) paths.tree_photo_path = await uploadTreePhoto(farmId, fileUri(treePhoto), 'tree')
    if (leafPhoto) paths.leaf_photo_path = await uploadTreePhoto(farmId, fileUri(leafPhoto), 'leaf')
    return paths
}

async function failed(entry: OutboxEntry, cause: unknown): Promise<Outcome> {
    if (cause instanceof ServerUnreachableError) return 'stop'
    // The session couldn't be refreshed (the user is sent to sign in), or the
    // server itself is failing: neither is this change's fault, so try later
    if (cause instanceof ApiError && (cause.status === 401 || cause.status >= 500)) return 'stop'

    const problem = cause instanceof ApiError
        ? describeApiError(cause, {}, `The server turned this down (error ${cause.status}).`)
        : `Couldn't upload the photos: ${cause instanceof Error ? cause.message : 'unknown error'}.`
    await updateEntry(entry.id, { status: 'needs-attention', problem })
    return 'next'
}

let started = false

/** Syncs now and on every reconnect. Called once the app knows who's signed in. */
export function startOutboxSync(): void {
    if (!started) {
        started = true
        subscribeConnectivity((state) => {
            if (state === 'online') syncOutbox()
        })
    }
    // The banner and lists learn about this account's waiting changes
    announceOutbox()
    syncOutbox()
}

// --- What the user can do with a waiting change -----------------------------

/** Throws a change away, with any photos it was holding. */
export async function discardChange(entry: OutboxEntry): Promise<void> {
    await removeEntry(entry.id)
    await deletePhotoFiles(entry)
}

/** Tries a change the server turned down again, e.g. once its farm is fixed. */
export async function retryChange(entry: OutboxEntry): Promise<void> {
    await updateEntry(entry.id, { status: 'pending', problem: undefined })
    syncOutbox()
}

/** The farmer's confirmed (or corrected) variety for a tree added offline; uploads it. */
export async function confirmTreeVariety(entry: OutboxEntry, variety: 'arabica' | 'robusta'): Promise<void> {
    if (entry.kind !== 'tree.create') return
    await updateEntry(entry.id, {
        body: { ...entry.body, type: variety },
        varietyConfirmed: true,
        status: 'pending',
    } as Partial<OutboxEntry>)
    syncOutbox()
}

/**
 * The waiting change behind a record on screen, if it has one: the entry that
 * created it (a "local-" id), or one that edits or deletes it.
 */
export async function pendingChangeFor(kind: 'harvest' | 'tree', id: string | number): Promise<OutboxEntry | null> {
    const recordId = String(id)
    const entries = await getOutbox()
    return entries.find((entry) => {
        if (localIdOf(entry) === recordId) return true
        if (kind === 'harvest') {
            return (entry.kind === 'harvest.update' || entry.kind === 'harvest.delete') && entry.harvestId === recordId
        }
        return (entry.kind === 'tree.update' || entry.kind === 'tree.delete') && entry.treeId === recordId
    }) ?? null
}
