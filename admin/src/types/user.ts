import type { UserRoles } from "./searchFilters"

// The shape that is being shown in the table
export interface User {
    id: string,
    fname: string,
    lname: string,
    role: UserRoles,
    status: "Active" | "Suspended",
    dateCreated: string,
    email: string,
    contact?: string,
}

// The shape of the data that the backend sends back
export interface UserDto {
    user_id: number;
    first_name: string;
    last_name: string;
    email: string;
    type: string;
    date_created: string;
    is_active: boolean; // This maps to status
    phone_number: string,
}