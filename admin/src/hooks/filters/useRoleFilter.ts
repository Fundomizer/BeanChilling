import type { RoleDropDownOptions } from "@/types/monitoring";
import { useMemo, useState } from "react";

/**
 * Custom hook for managing the state of the `AppRoleDropDownFilter` component.
 * 
 *  
 * @param items The items to filter through
 * @param getRole Function on how to access the "role" property
 * @returns {role, setRole, filtered} `role` is the current role. `setRole` setter function for that role. `filtered` filtered list of items.
 */
export function useRoleFilter<T>(items: T[], getRole: (item: T) => string | null | undefined) {
    const [role, setRole] = useState<RoleDropDownOptions>("All");

    const filtered = useMemo(
        () => (role === "All" ? items : items.filter((item) => getRole(item) === role)),
        [items, role, getRole]
    );

    return { role, setRole, filtered };
}