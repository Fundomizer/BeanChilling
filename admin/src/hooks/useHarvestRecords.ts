import { getHarvestRecords } from "@/services/farms_services";
import type { HarvestRecord } from "@/types/harvestRecord";
import { useCallback, useEffect, useState } from "react";

export function useHarvestRecords(farmId: string | number) {
    const [harvestRecords, setHarvestRecords] = useState<HarvestRecord[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0); // easy way to tell the site to reload the resource

    useEffect(() => {

        let cancelled = false; // To stop results if page is unmounted mid-request

        setIsLoading(true);
        setError(null);

        getHarvestRecords(farmId)
            .then((response) => {
                if (!cancelled) setHarvestRecords(response)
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

    return { harvestRecords, isLoading, error, refetch };
}