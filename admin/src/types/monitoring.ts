import type { UserRoles } from "./searchFilters";
import type { User } from "./user";

export interface ActivityLog {
    id: string;
    action: string,
export interface ActivityLogDto {
    log_id: number,
    date: string,
    time: string
    title: string,
    description: string,
    category: string,
    user_id: number | null | undefined,
    user_name: string | null | undefined,
    user_type: string | null | undefined
}

export type RoleDropDownOptions = "All" | UserRoles

export interface FailedLogins {
    id: string,
    ip: string,
    location: string,
    user: User,
    attempts: number,
    date: string,
    time: string,
}

export interface InactiveAccounts {
    id: string,
    user: User,
    timeInactive: string,
}

export interface SuspendedAccounts {
    id: string,
    user: User,
    reason: string,
    dateSuspended: string,
    timeSuspended: string
}