export interface activityLog {
    id: string;
    action: string,
    username: string,
    userRole: string,
    resource: string,
    timestamp: string
}

export type roleDropDownOptions = "All" | "Farmer" | "Roaster" | "Admin";