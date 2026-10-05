import type { userRoles } from "./user";

export interface activityLog {
    id: string;
    action: string,
    username: string,
    userRole: userRoles,
    resource: string,
    timestamp: string
}

export type roleDropDownOptions = "All" | userRoles