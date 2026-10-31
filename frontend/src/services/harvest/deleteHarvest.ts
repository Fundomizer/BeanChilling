import { sendJson } from '../apiClient';
import { announceOutbox, getOutbox, localIdOf } from '../offline/outbox';
import { sendOrQueue } from '../offline/sendOrQueue';
import { discardChange } from '../offline/sync';
import { HarvestRecord } from '../../types/HarvestTypes';

/**
 * Deleting a harvest record, with a few seconds to undo it.
 *
 * The record leaves every list at once (pendingOverlay.ts hides it), and the
 * delete is only sent once UNDO_MS have passed without Undo. Sent, it goes
 * through the outbox like any other change, so it also works offline. If the
 * app is closed inside that window, nothing was sent and the record stays:
 * the safe way to lose a delete.
 */

export const UNDO_MS = 5000

export type DeletedHarvest = Pick<HarvestRecord, 'id' | 'farmName' | 'harvestDate' | 'quantity'>

const waiting = new Map<string, { record: DeletedHarvest; timer: ReturnType<typeof setTimeout> }>()
const listeners = new Set<(latest: DeletedHarvest | null) => void>()

/** Ids hidden from the lists because they're being deleted. */
export function harvestsBeingDeleted(): ReadonlySet<string> {
    return new Set(waiting.keys())
}

/** Hides the record now and deletes it once the undo window has passed. */
export function deleteHarvestWithUndo(record: DeletedHarvest): void {
    if (waiting.has(record.id)) return
    const timer = setTimeout(() => {
        send(record).finally(() => {
            waiting.delete(record.id)
            announceOutbox()
        })
    }, UNDO_MS)
    waiting.set(record.id, { record, timer })
    changed(record)
}

/** Brings the record back, if the delete hasn't been sent yet. */
export function undoHarvestDelete(id: string): boolean {
    const entry = waiting.get(id)
    if (!entry) return false
    clearTimeout(entry.timer)
    waiting.delete(id)
    changed(null)
    return true
}

/** Calls `listener` with each record just deleted (null after an undo). */
export function subscribeHarvestDeletes(listener: (latest: DeletedHarvest | null) => void): () => void {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

function changed(latest: DeletedHarvest | null) {
    listeners.forEach((listener) => listener(latest))
    // Lists re-read through the overlay, which now hides (or shows) it
    announceOutbox()
}

async function send(record: DeletedHarvest): Promise<void> {
    // Made offline and never uploaded: dropping its waiting change is the delete
    const entries = await getOutbox()
    const local = entries.find((entry) => localIdOf(entry) === record.id)
    if (local) {
        await discardChange(local)
        return
    }
    // A waiting edit of a record about to be deleted would only fail later
    const edit = entries.find((entry) => entry.kind === 'harvest.update' && entry.harvestId === record.id)
    if (edit) await discardChange(edit)

    await sendOrQueue(
        () => sendJson(`/api/harvests/${record.id}`, 'DELETE'),
        { kind: 'harvest.delete', harvestId: record.id, harvestDate: record.harvestDate, farmName: record.farmName },
    ).catch(() => {
        // The server turned it down (e.g. already gone, or someone else's): the
        // next reload shows the truth either way
    })
}
