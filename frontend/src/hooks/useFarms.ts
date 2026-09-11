import { useCallback, useEffect, useState } from 'react';
import { Farm } from '../types/FarmTypes';
import { getFarms } from '../services/farms/getFarms';

export function useFarms() {
    const [data, setData] = useState<Farm[] | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const load = useCallback((signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        return getFarms(signal)
            .then((result) => {
                setData(result)
                setLoading(false)
            })
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setError('Could not load your farms')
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
