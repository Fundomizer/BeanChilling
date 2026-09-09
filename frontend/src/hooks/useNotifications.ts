import { useCallback, useEffect, useState } from 'react';
import { AppNotification } from '../types/NotificationTypes';
import { getNotifications } from '../services/notifications/getNotifications';

export function useNotifications() {
    const [data, setData] = useState<AppNotification[] | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const load = useCallback((signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        return getNotifications(signal)
            .then((result) => {
                setData(result)
                setLoading(false)
            })
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setError('Could not load notifications')
                setLoading(false)
            })
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        load(controller.signal)
        return () => controller.abort()
    }, [load])

    return { data, loading, error, reload: () => load() }
}
