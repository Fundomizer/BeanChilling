import { useCallback, useEffect, useState } from "react";
import { isApiError } from "@/services/client_services";

/**
 * Runs `fetcher` when the component mounts and exposes loading/error state plus `refetch`.
 * `fetcher` must be a stable reference (a function imported from a service file),
 * not an inline arrow, or the effect re-runs on every render.
 */
export function useFetch<T>(fetcher: () => Promise<T>) {
    const [data, setData] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false; // ignore results after unmount

        setIsLoading(true);
        setError(null);

        fetcher()
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((err) => {
                if (cancelled) return;
                setError(isApiError(err) ? `Failed to load data (${err.code}).` : "Can't reach the server.");
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [fetcher, reloadKey]);

    const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

    return { data, isLoading, error, refetch };
}