import { useCallback, useEffect, useState } from 'react';
import { Dashboard } from '../types/DashboardTypes';
import { getDashboard } from '../services/dashboard/getDashboard';

type AsyncState<T> = {
    data: T | null
    loading: boolean
    error: string | null
}

const initialState = { data: null, loading: true, error: null }

/**
 * Loads the dashboard: the greeting, the stat tiles and the quick actions.
 *
 * One request now that the weather panel is gone, so there is no second
 * resource to fail independently.
 */
export function useDashboard() {
    const [dashboard, setDashboard] = useState<AsyncState<Dashboard>>(initialState)

    const loadDashboard = useCallback((signal?: AbortSignal) => {
        setDashboard((prev) => ({ ...prev, loading: true, error: null }))
        return getDashboard(signal)
            .then((data) => setDashboard({ data, loading: false, error: null }))
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setDashboard({ data: null, loading: false, error: 'Could not load your dashboard' })
            })
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        loadDashboard(controller.signal)
        return () => controller.abort()
    }, [loadDashboard])

    return { dashboard, reloadDashboard: () => loadDashboard() }
}
