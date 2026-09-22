import { useCallback, useEffect, useState } from 'react';

interface EditableRecordOptions<T> {
    /** Fetches the record, or builds a blank one when adding. */
    load: (signal?: AbortSignal) => Promise<T>;
    save: (value: T) => Promise<unknown>;
    /** Only the edit screens pass this. */
    remove?: (value: T) => Promise<unknown>;
    loadError: string;
    /**
     * What to tell the user when a save or delete fails. A function gets the
     * failure itself, so a form can pass on the server's reason (e.g. which
     * email on a farm isn't a roaster) instead of a generic sentence.
     */
    saveError: string | ((cause: unknown) => string);
}

/**
 * Loads one record, tracks edits to it, and writes it back.
 *
 * The profile, farm and harvesting forms all do exactly this, so the fetching
 * and the dirty state live here and each screen supplies the calls.
 */
export function useEditableRecord<T>({
    load,
    save,
    remove,
    loadError,
    saveError,
}: EditableRecordOptions<T>) {
    const [data, setData] = useState<T | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)
    // Kept apart from `error` on purpose: `error` replaces the whole form with
    // a message and a reload, which would throw away what the user just typed.
    const [saveFailure, setSaveFailure] = useState<string | null>(null)

    const fetch = useCallback(
        (signal?: AbortSignal) => {
            setLoading(true)
            setError(null)
            return load(signal)
                .then((result) => {
                    setData(result)
                    setLoading(false)
                })
                .catch((cause: Error) => {
                    if (cause.name === 'AbortError') return
                    setError(loadError)
                    setLoading(false)
                })
        },
        [load, loadError],
    )

    useEffect(() => {
        const controller = new AbortController()
        fetch(controller.signal)
        return () => controller.abort()
    }, [fetch])

    /** Updates one field locally as the user types. */
    const change = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
        setSaveFailure(null)
        setData((prev) => (prev ? { ...prev, [field]: value } : prev))
    }, [])

    const commit = useCallback(async () => {
        if (!data) return false
        setSaving(true)
        setSaveFailure(null)
        try {
            await save(data)
            return true
        } catch (cause) {
            setSaveFailure(describeFailure(saveError, cause))
            return false
        } finally {
            setSaving(false)
        }
    }, [data, save, saveError])

    const destroy = useCallback(async () => {
        if (!data || !remove) return false
        setSaving(true)
        setSaveFailure(null)
        try {
            await remove(data)
            return true
        } catch (cause) {
            setSaveFailure(describeFailure(saveError, cause))
            return false
        } finally {
            setSaving(false)
        }
    }, [data, remove, saveError])

    return {
        data,
        loading,
        error,
        saving,
        saveFailure,
        reload: () => fetch(),
        change,
        save: commit,
        remove: destroy,
    }
}

function describeFailure(saveError: EditableRecordOptions<unknown>['saveError'], cause: unknown): string {
    return typeof saveError === 'function' ? saveError(cause) : saveError
}
