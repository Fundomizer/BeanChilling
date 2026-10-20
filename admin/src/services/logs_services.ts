import type { ActivityLog, ActivityLogDto } from "@/types/monitoring";
import { apiFetch } from "./client_services";
import type { UserRoles } from "@/types/searchFilters";

const USER_TYPE: Record<string, UserRoles> = {
    farm_owner: "Farmer",
    system_administrator: "Admin", // Removed roasters here since we're turning it into "guests" instead
};

function toActivityLog(dto: ActivityLogDto): ActivityLog {
    return {
        id: dto.log_id,
        date: dto.date,
        time: dto.time,
        action: dto.title,
        actionDescription: dto.description,
        category: dto.category,
        userId: dto.user_id,
        username: dto.user_name,
        userRole: dto.user_type ? USER_TYPE[dto.user_type] : undefined,
        resourceId: dto.farm_id,
        resource: dto.farm_name,
    }
}

export async function getLogs() {
    const response = await apiFetch<{ logs: ActivityLogDto[] }>(
        "/admin/monitoring/act-logs",
        { method: "GET" },
    )
    return response.logs.map(toActivityLog)
}