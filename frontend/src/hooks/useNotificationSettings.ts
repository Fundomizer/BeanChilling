import { useCallback, useEffect, useState } from 'react';
import { NotificationSettings } from '../types/SettingsTypes';
import {
    getNotificationSettings,
    setNotificationsEnabled,
} from '../services/settings/notificationSettings';

export function useNotificationSettings() {
    const [data, setData] = useState<NotificationSettings | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const load = useCallback((signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        return getNotificationSettings(signal)
            .then((result) => {
                setData(result)
                setLoading(false)
            })
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setError('Could not load your settings')
                setLoading(false)
            })
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        load(controller.signal)
        return () => controller.abort()
    }, [load])

    /**
     * Flips the switch immediately and writes through, restoring the previous
     * value if the write fails, so the control never feels laggy.
     */
    const toggle = useCallback((next: boolean) => {
        setData((prev) => (prev ? { ...prev, enabled: next } : prev))
        setNotificationsEnabled(next).catch(() => {
            setData((prev) => (prev ? { ...prev, enabled: !next } : prev))
        })
    }, [])

    return { data, loading, error, reload: () => load(), toggle }
}
