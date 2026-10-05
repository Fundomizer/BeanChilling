export interface User {
    id: string,
    fname: string,
    lname: string,
    role: UserRoles,
    status: "Active" | "Suspended" | "Inactive"
    lastActive: string
}

export type UserRoles = "Farmer" | "Roaster" | "Admin";