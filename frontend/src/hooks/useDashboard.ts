import { useCallback, useEffect, useState } from 'react';
import { Dashboard } from '../types/DashboardTypes';
import { WeatherSnapshot } from '../types/WeatherTypes';
import { getDashboard } from '../services/dashboard/getDashboard';
import { getWeather } from '../services/dashboard/getWeather';

type AsyncState<T> = {
    data: T | null
    loading: boolean
    error: string | null
}

const initialState = { data: null, loading: true, error: null }

/**
 * Loads everything the dashboard screen needs.
 *
 * The two requests are tracked separately so a weather outage still leaves the
 * stat tiles on screen, and vice versa.
 */
export function useDashboard() {
    const [dashboard, setDashboard] = useState<AsyncState<Dashboard>>(initialState)
    const [weather, setWeather] = useState<AsyncState<WeatherSnapshot>>(initialState)

    const loadDashboard = useCallback((signal?: AbortSignal) => {
        setDashboard((prev) => ({ ...prev, loading: true, error: null }))
        return getDashboard(signal)
            .then((data) => setDashboard({ data, loading: false, error: null }))
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setDashboard({ data: null, loading: false, error: 'Could not load your dashboard' })
            })
    }, [])

    const loadWeather = useCallback((signal?: AbortSignal) => {
        setWeather((prev) => ({ ...prev, loading: true, error: null }))
        return getWeather(signal)
            .then((data) => setWeather({ data, loading: false, error: null }))
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setWeather({ data: null, loading: false, error: 'Weather unavailable' })
            })
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        loadDashboard(controller.signal)
        loadWeather(controller.signal)
        return () => controller.abort()
    }, [loadDashboard, loadWeather])

    return {
        dashboard,
        weather,
        reloadDashboard: () => loadDashboard(),
        reloadWeather: () => loadWeather(),
    }
}
