export interface user {
    id: string,
    fname: string,
    lname: string,
    role: userRoles,
    status: "Active" | "Suspended" | "Inactive"
    lastActive: string
}

export type userRoles = "Farmer" | "Roaster" | "Admin";