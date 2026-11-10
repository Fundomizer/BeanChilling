import type { UserRoles } from "@/types/searchFilters";
import type { User, UserDto } from "@/types/user";
import { apiFetch } from "./client_services";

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
        email: dto.email,
        contact: dto.phone_number
    };
}

export async function getUsers(): Promise<User[]> {
    const res = await apiFetch<{ users: UserDto[] }>(
        "/admin/management/users",
        { method: "GET" },
    );
    return res.users.map(toUser);
}

export interface NewUserForm {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: string;
}

export async function addUser(input: NewUserForm): Promise<User> {
    const res = await apiFetch<{ user: UserDto }>("/admin/management/create_user", {
        method: "POST",
        body: JSON.stringify({
            first_name: input.firstName,
            last_name: input.lastName,
            email: input.email,
            password: input.password,
            type: input.role,
        }),
    });
    return toUser(res.user);
}

export async function banUser(userId: number): Promise<User> {
    const response = await apiFetch<{ user: UserDto }>(
        `/admin/management/ban/${userId}`,
        { method: "POST" },
    )

    return toUser(response.user)
}

export async function unbanUser(userId: number): Promise<User> {
    const response = await apiFetch<{ user: UserDto }>(
        `/admin/management/unban/${userId}`,
        { method: "POST" },
    )

    return toUser(response.user)
}

export interface UpdateUserInput {
    firstName?: string;
    lastName?: string;
    email?: string;
}

export async function updateUser(id: string, changes: UpdateUserInput): Promise<User> {
    // Only send what changed, so an old email that fails today's validation can't block a name fix.
    const body: Record<string, string> = {};
    if (changes.firstName !== undefined) body.first_name = changes.firstName;
    if (changes.lastName !== undefined) body.last_name = changes.lastName;
    if (changes.email !== undefined) body.email = changes.email;

    const res = await apiFetch<{ user: UserDto }>(`/admin/management/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
    });
    return toUser(res.user);
}