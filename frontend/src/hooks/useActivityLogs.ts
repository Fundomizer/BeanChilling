import { useCallback, useEffect, useState } from 'react';
import { ActivityLog } from '../types/ActivityLogTypes';
import { getActivityLogs } from '../services/activity/getActivityLogs';

export function useActivityLogs() {
    const [data, setData] = useState<ActivityLog[] | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const load = useCallback((signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        return getActivityLogs(signal)
            .then((result) => {
                setData(result)
                setLoading(false)
            })
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setError('Could not load your activity')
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
