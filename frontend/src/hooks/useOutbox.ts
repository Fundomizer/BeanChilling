import { useEffect, useState } from 'react';
import { getOutbox, OutboxEntry, subscribeOutbox } from '../services/offline/outbox';

/** The signed-in user's waiting changes, kept current as they're added, sent or discarded. */
export function useOutbox(): OutboxEntry[] {
    const [entries, setEntries] = useState<OutboxEntry[]>([])

    useEffect(() => {
        let active = true
        const refresh = () => {
            getOutbox().then((next) => {
                if (active) setEntries(next)
            })
        }
        refresh()
        const unsubscribe = subscribeOutbox(refresh)
        return () => {
            active = false
            unsubscribe()
        }
    }, [])

    return entries
}

/** Changes the user has to act on: turned down by the server, or a tree variety to confirm. */
export function needsUser(entry: OutboxEntry): boolean {
    return entry.status === 'needs-attention' || entry.status === 'awaiting-confirmation'
}
