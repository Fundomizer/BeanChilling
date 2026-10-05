import type { UserRoles } from "./searchFilters"

export interface User {
    id: string,
    fname: string,
    lname: string,
    role: UserRoles,
    status: "Active" | "Suspended" | "Inactive"
    lastActive: string
}
