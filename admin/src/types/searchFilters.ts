export type DateRangeValue = "all" | "today" | "7d" | "30d" | "90d";
export type DateRangeOption = { value: DateRangeValue; label: string };
export type SeverityFilter = "All" | "Critical" | "Warning";
export type UserRoles = "Farmer" | "Admin";

export type UserStatus = "Active" | "Suspended";
export type StatusDropDownOptions = "All" | UserStatus;