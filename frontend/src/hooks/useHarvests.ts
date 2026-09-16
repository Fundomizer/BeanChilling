import { useCallback, useEffect, useState } from 'react';
import { HarvestRecord } from '../types/HarvestTypes';
import { getHarvests } from '../services/harvest/getHarvests';

export function useHarvests() {
    const [data, setData] = useState<HarvestRecord[] | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const load = useCallback((signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        return getHarvests(signal)
            .then((result) => {
                setData(result)
                setLoading(false)
            })
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setError('Could not load your records')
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
