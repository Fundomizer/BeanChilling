import { useMemo, useState } from "react";
import { DATE_RANGE_OPTIONS } from "@/constants/searchFilterVars";
import type { DateRangeOption, DateRangeValue } from "@/types/searchFilters";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** How many calendar days each range covers, counting today. */
const RANGE_DAYS: Record<Exclude<DateRangeValue, "all">, number> = {
    today: 1,
    "7d": 7,
    "30d": 30,
    "90d": 90,
};

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" for a Date, in the browser's local timezone. */
function toLocalDateKey(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Reduces a value to a "YYYY-MM-DD" key, or null if it can't be read.
 * - "2026-10-13" (date only) is used as-is. It's a calendar date, so no timezone conversion.
 * - A Date, or a string with a time, becomes the local calendar day it falls on.
 */
function toDateKey(value: string | Date | null | undefined): string | null {
    if (!value) return null;
    if (typeof value === "string" && DATE_ONLY.test(value)) return value;

    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : toLocalDateKey(date);
}

/** First day (as a key) that counts for a range, or null when the range has no limit. */
function getRangeStartKey(value: DateRangeValue, now: Date): string | null {
    if (value === "all") return null;
    // Built from year/month/day, so month rollover and daylight-saving changes are handled for us.
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (RANGE_DAYS[value] - 1));
    return toLocalDateKey(start);
}

/**
 * Filters items by how recent their date is. Works for date-only fields and for full timestamps.
 *
 * @param items The items to filter
 * @param getDate How to read an item's date: a "YYYY-MM-DD" string, an ISO timestamp, or a Date.
 *   Define it outside the component, or inline if you accept recomputing on each render.
 */
export function useDateRangeFilter<T>(
    items: T[],
    getDate: (item: T) => string | Date | null | undefined,
    initial: DateRangeOption = DATE_RANGE_OPTIONS[0],
) {
    const [dateRange, setDateRange] = useState<DateRangeOption>(initial);

    const filtered = useMemo(() => {
        const startKey = getRangeStartKey(dateRange.value, new Date());
        if (!startKey) return items; // "All time" keeps everything, including rows with no date

        return items.filter((item) => {
            const key = toDateKey(getDate(item));
            // ISO date keys sort in date order, so a plain string comparison is enough
            return key !== null && key >= startKey;
        });
    }, [items, dateRange, getDate]);

    return { dateRange, setDateRange, filtered };
}