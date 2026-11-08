import { getFarmTrees } from "@/services/farms_services";
import type { CoffeeTree } from "@/types/farms";
import { useCallback, useEffect, useState } from "react";

export function useCoffeeTrees(farmId: number | string) {
    const [trees, setTrees] = useState<CoffeeTree[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0); // easy way to tell the site to reload the resource

    useEffect(() => {

        let cancelled = false; // To stop results if page is unmounted mid-request

        setIsLoading(true);
        setError(null);

        getFarmTrees(farmId)
            .then((response) => {
                if (!cancelled) setTrees(response)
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

    console.log("Trees: ", trees)
    return { trees, isLoading, error, refetch };
};
