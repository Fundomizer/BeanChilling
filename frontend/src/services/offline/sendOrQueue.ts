import { ServerUnreachableError } from '../apiClient';
import { getConnectivity } from './connectivity';
import { enqueue, OutboxChange } from './outbox';

/** Whether a save reached the server, or was kept on the phone to upload later. */
export type WriteOutcome = 'saved' | 'queued'

/**
 * Sends a change now if the server can be reached, and otherwise keeps it in
 * the outbox to upload later -- so saving works the same offline, with the
 * banner and the record's own badge saying it hasn't uploaded yet.
 *
 * Any answer from the server, including a validation error, is final and is
 * thrown as usual: only "couldn't reach the server at all" queues.
 *
 * Known gap: a request that times out may still have reached the server, so
 * uploading its queued copy later can duplicate a new record. Ruling that out
 * needs the server to recognise a repeat (an id the phone makes up per
 * change); a refused connection, the usual offline case, is safe.
 */
export async function sendOrQueue(send: () => Promise<unknown>, change: OutboxChange): Promise<WriteOutcome> {
    if (getConnectivity() === 'offline') {
        await enqueue(change)
        return 'queued'
    }

    try {
        await send()
        return 'saved'
    } catch (cause) {
        if (!(cause instanceof ServerUnreachableError)) throw cause
        await enqueue(change)
        return 'queued'
    }
}
