import type { UserRoles } from "@/types/searchFilters";
import type { User, UserDto } from "@/types/user";
import { apiFetch } from "./client";

const ROLE_LABELS: Record<string, UserRoles> = {
    farm_owner: "Farmer",
    system_administrator: "Admin", // Removed roasters here since we're turning it into "guests" instead
};

function toUser(dto: UserDto): User {
    return {
        id: String(dto.user_id),
        fname: dto.first_name,
        lname: dto.last_name,
        role: ROLE_LABELS[dto.type] ?? "Unkown",
        status: dto.is_active ? "Active" : "Suspended",
        dateCreated: dto.date_created,
    };
}

export async function getUsers(): Promise<User[]> {
    const res = await apiFetch<{ users: UserDto[] }>(
        "/admin/management/users",
        { method: "GET" },
        { auth: false },
    );
    return res.users.map(toUser);
}