import { useCallback, useEffect, useState } from 'react';
import { UserProfile } from '../types/ProfileTypes';
import { getUserProfile, updateUserProfile } from '../services/user/getUserProfile';

export function useUserProfile() {
    const [data, setData] = useState<UserProfile | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    const load = useCallback((signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        return getUserProfile(signal)
            .then((result) => {
                setData(result)
                setLoading(false)
            })
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setError('Could not load your details')
                setLoading(false)
            })
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        load(controller.signal)
        return () => controller.abort()
    }, [load])

    /** Updates one field locally as the user types. */
    const change = useCallback((field: keyof UserProfile, value: string) => {
        setData((prev) => (prev ? { ...prev, [field]: value } : prev))
    }, [])

    const save = useCallback(async () => {
        if (!data) return false
        setSaving(true)
        try {
            await updateUserProfile(data)
            return true
        } catch {
            setError('Could not save your details')
            return false
        } finally {
            setSaving(false)
        }
    }, [data])

    return { data, loading, error, saving, reload: () => load(), change, save }
}
