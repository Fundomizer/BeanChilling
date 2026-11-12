import { useMemo, useState } from "react";
import type { StatusDropDownOptions } from "@/types/searchFilters";

/**
 * Filters items by status, for use with AppDropDownFilters.
 *
 * @param items The items to filter
 * @param getStatus How to read an item's status
 * @returns `status` / `setStatus` for the dropdown, and the `filtered` items
 */
export function useStatusUserFilter<T>(items: T[], getStatus: (item: T) => string) {
    const [status, setStatus] = useState<StatusDropDownOptions>("All");

    const filtered = useMemo(
        () => (status === "All" ? items : items.filter((item) => getStatus(item) === status)),
        [items, status, getStatus],
    );

    return { status, setStatus, filtered };
}