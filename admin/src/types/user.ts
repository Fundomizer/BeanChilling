export interface user {
    id: string,
    fname: string,
    lname: string,
    role: string,
    status: "Active" | "Suspended" | "Inactive"
    lastActive: string
}