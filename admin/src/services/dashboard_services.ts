import { apiFetch } from "@/services/client_services";
import type { DashboardActivity, DashboardSummary } from "@/types/monitoring";

// What the backend actually sends (see get_dashboard() in Flask)
interface DashboardActivityDto {
    log_id: number;
    title: string | null;
    description: string | null;
    date: string | null;
    time: string;
}

interface DashboardSummaryDto {
    stats: {
        total_farms: number;
        total_users: number;
        farmers: number;
        roasters: number;
        suspended_users: number;
    };
    recent_activity: DashboardActivityDto[];
}

function toActivity(dto: DashboardActivityDto): DashboardActivity {
    return {
        id: String(dto.log_id),
        title: dto.title ?? "",
        description: dto.description ?? "",
        timestamp: dto.date ? `${dto.date} ${dto.time} UTC` : "",
    };
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
    const res = await apiFetch<DashboardSummaryDto>("/admin/dashboard/summary");

    return {
        stats: {
            totalFarms: res.stats.total_farms,
            totalUsers: res.stats.total_users,
            farmers: res.stats.farmers,
            roasters: res.stats.roasters,
            suspendedUsers: res.stats.suspended_users,
        },
        recentActivity: res.recent_activity.map(toActivity),
    };
}