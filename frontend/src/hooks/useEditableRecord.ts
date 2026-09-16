import { useCallback, useEffect, useState } from 'react';

interface EditableRecordOptions<T> {
    /** Fetches the record, or builds a blank one when adding. */
    load: (signal?: AbortSignal) => Promise<T>;
    save: (value: T) => Promise<unknown>;
    /** Only the edit screens pass this. */
    remove?: (value: T) => Promise<unknown>;
    loadError: string;
    saveError: string;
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
        setData((prev) => (prev ? { ...prev, [field]: value } : prev))
    }, [])

    const commit = useCallback(async () => {
        if (!data) return false
        setSaving(true)
        try {
            await save(data)
            return true
        } catch {
            setError(saveError)
            return false
        } finally {
            setSaving(false)
        }
    }, [data, save, saveError])

    const destroy = useCallback(async () => {
        if (!data || !remove) return false
        setSaving(true)
        try {
            await remove(data)
            return true
        } catch {
            setError(saveError)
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
        reload: () => fetch(),
        change,
        save: commit,
        remove: destroy,
    }
}
