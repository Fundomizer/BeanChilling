import type { RoleDropDownOptions } from "@/types/monitoring";
import type { DateRangeOption, SeverityFilter, StatusDropDownOptions } from "@/types/searchFilters";

export const ROLE_OPTIONS: RoleDropDownOptions[] = ["All", "Farmer", "Admin"];
export const DATE_RANGE_OPTIONS: DateRangeOption[] = [
    { value: "all", label: "All time" },
    { value: "today", label: "Today" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
    { value: "90d", label: "Last 90 days" },
];
export const SERVERITY_OPTIONS: SeverityFilter[] = ["All", "Critical", "Warning"];
export const STATUS_OPTIONS: StatusDropDownOptions[] = ["All", "Active", "Suspended"];