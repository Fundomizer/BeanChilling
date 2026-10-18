import { getLogs } from "@/services/logs_services";
import type { ActivityLog } from "@/types/monitoring";
import { useCallback, useEffect, useState } from "react";

export function useLogs() {
    const [logs, setLogs] = useState<ActivityLog[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0); // easy way to tell the site to reload the resource

    useEffect(() => {

        let cancelled = false; // To stop results if page is unmounted mid-request

        setIsLoading(true);
        setError(null);

        getLogs()
            .then((response) => {
                if (!cancelled) setLogs(response)
            })
            .catch((err) => {
                setError(`Error Loading: ${err}`)
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false)
            })

        return () => {
            cancelled = true;
        };
    }, [reloadKey])

    const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

    return { logs, isLoading, error, refetch };
};
