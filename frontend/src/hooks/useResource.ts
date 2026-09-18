import { useCallback, useEffect, useState } from 'react';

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
        (signal?: AbortSignal) => {
            setLoading(true)
            setError(null)
            return fetch(signal)
                .then((result) => {
                    setData(result)
                    setLoading(false)
                })
                .catch((cause: Error) => {
                    // An aborted request means the screen unmounted, not a failure
                    if (cause.name === 'AbortError') return
                    setError(errorMessage)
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

    // Memoised because callers pass it to useFocusEffect, which re-fires on
    // every new closure
    const reload = useCallback(() => load(), [load])

    return { data, setData, loading, error, reload }
}
