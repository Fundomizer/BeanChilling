import { useCallback, useEffect, useState } from 'react';
import { DrawerUser } from '../types/DrawerTypes';
import { getCurrentUser } from '../services/user/getCurrentUser';

/**
 * The signed-in person.
 *
 * Used by the navigation drawer and the profile screen, which both show the
 * same name, role and photo.
 */
export function useCurrentUser() {
    const [data, setData] = useState<DrawerUser | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const load = useCallback((signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        return getCurrentUser(signal)
            .then((result) => {
                setData(result)
                setLoading(false)
            })
            .catch((cause: Error) => {
                if (cause.name === 'AbortError') return
                setError('Could not load your profile')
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
