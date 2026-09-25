import { useCallback, useEffect, useState } from 'react';
import { ServerUnreachableError } from '../services/apiClient';
import { subscribeConnectivity } from '../services/offline/connectivity';
import { subscribeOutbox } from '../services/offline/outbox';

/** Offline, and nothing for this screen was saved on the phone before. */
const NOT_SAVED_OFFLINE = "You're offline, and this hasn't been saved on this phone yet."

/**
 * Loads one read-only resource and tracks the request around it.
 * useEditableRecord covers the writable case.
 *
 * `fetch` must keep a stable identity or the effect re-runs forever - pass an
 * imported service function, or wrap a closure in useCallback.
 */
export function useResource<T>(
    fetch: (signal?: AbortSignal) => Promise<T>,
    errorMessage: string,
) {
    const [data, setData] = useState<T | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const load = useCallback(
        // quiet: refresh in place, without the loading state that swaps the
        // screen for a spinner -- for updates the user didn't ask for
        (signal?: AbortSignal, quiet = false) => {
            if (!quiet) setLoading(true)
            setError(null)
            return fetch(signal)
                .then((result) => {
                    setData(result)
                    setLoading(false)
                })
                .catch((cause: Error) => {
                    // An aborted request means the screen unmounted, not a failure
                    if (cause.name === 'AbortError') return
                    setError(cause instanceof ServerUnreachableError ? NOT_SAVED_OFFLINE : errorMessage)
                    setLoading(false)
                })
        },
        [fetch, errorMessage],
    )

    useEffect(() => {
        const controller = new AbortController()
        load(controller.signal)
        return () => controller.abort()
    }, [load])

    // Offline, the screen shows what was saved on the phone; once the server
    // answers again, swap in the live data without the user having to act.
    useEffect(
        () => subscribeConnectivity((state) => {
            if (state === 'online') load()
        }),
        [load],
    )

    // A change saved offline, uploaded, or discarded changes what this screen
    // should show (offline/pendingOverlay.ts) -- reload so it does, quietly
    useEffect(() => subscribeOutbox(() => load(undefined, true)), [load])

    // Memoised because callers pass it to useFocusEffect, which re-fires on
    // every new closure
    const reload = useCallback(() => load(), [load])

    return { data, setData, loading, error, reload }
}
