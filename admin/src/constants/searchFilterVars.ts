import type { RoleDropDownOptions } from "@/types/monitoring";
import type { DateRangeOption, SeverityFilter } from "@/types/searchFilters";

export const roleOptions: RoleDropDownOptions[] = ["All", "Farmer", "Roaster", "Admin"];
export const dateRangeOptions: DateRangeOption[] = [
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
    { value: "90d", label: "Last 90 days" },
];
export const severityOptions: SeverityFilter[] = ["All", "Critical", "Warning"];