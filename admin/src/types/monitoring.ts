import type { UserRoles } from "./searchFilters";
import type { User } from "./user";

export interface ActivityLog {
    id: string;
    action: string,
    username: string,
    userRole: UserRoles,
    resource: string,
    timestamp: string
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