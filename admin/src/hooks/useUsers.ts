// This file fetches and tracks the users
// Mainly used in the "user management"

import { getUsers } from "@/services/users_services"
import type { User } from "@/types/user"
import { useCallback, useEffect, useState } from "react"

export function useUsers() {
    const [users, setUser] = useState<User[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0); // easy way to tell the site to reload the resource

    useEffect(() => {

        let cancelled = false; // To stop results if page is unmounted mid-request

        setIsLoading(true);
        setError(null);

        getUsers()
            .then((response) => {
                if (!cancelled) setUser(response)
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

    return { users, isLoading, error, refetch };
}