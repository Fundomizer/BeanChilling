import { useCallback, useEffect, useState } from 'react';

/**
 * Loads one read-only resource and tracks the request around it.
 *
 * Seven hooks were repeating this block verbatim; the only things that ever
 * differed were the call and the message shown when it failed. useEditableRecord
 * covers the writable case.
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

    /**
     * Stable across renders on purpose: callers put this in a dependency array
     * (useFocusEffect, for one), and a fresh closure each render would make the
     * effect re-fire forever.
     */
    const reload = useCallback(() => load(), [load])

    // setData is exposed for the one screen that writes through optimistically
    return { data, setData, loading, error, reload }
}
