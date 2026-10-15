// This file fetches and tracks the users
// Mainly used to in the "user management"

import { getUsers } from "@/services/users"
import type { User } from "@/types/user"
import { useCallback, useEffect, useState } from "react"

export function useUsers() {
    const [users, setUser] = useState<User[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0); // easy way to tell the site to reload the resource

    useEffect(() => {


        setIsLoading(true);
        setError(null);

        getUsers()
            .then((response) => {
                setUser(response)
            })
            .catch((err) => {
                console.log("Error in trying to get the users: ", err)
            })
    }, [reloadKey])

    const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

    return { users, isLoading, error, refetch };
}