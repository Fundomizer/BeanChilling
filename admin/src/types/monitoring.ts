import type { UserRoles } from "./searchFilters";
import type { User } from "./user";

// Dashboard specific

export interface DashboardStats {
    totalFarms: number;
    totalUsers: number;
    farmers: number;
    roasters: number;
    suspendedUsers: number;
}

export interface DashboardActivity {
    id: string;
    title: string;
    description: string;
    timestamp: string;
}

export interface DashboardSummary {
    stats: DashboardStats;
    recentActivity: DashboardActivity[];
}

// Page specific
export interface ActivityLog {
    id: string | number;
    date: string | Date,
    time: string | Date,
    action: string,
    actionDescription: string,
    category: string,
    userId: string | number | null | undefined
    username: string | null | undefined,
    userRole: UserRoles | null | undefined,
    resource?: string | null,
    resourceId?: number | null | undefined,
}

export interface ActivityLogDto {
    log_id: number,
    date: string,
    time: string
    title: string,
    description: string,
    category: string,
    user_id: number | null | undefined,
    user_name: string | null | undefined,
    user_type: string | null | undefined,
    farm_id: number | null | undefined,
    farm_name: string | undefined | null,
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