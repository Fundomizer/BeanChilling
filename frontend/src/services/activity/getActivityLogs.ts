import { getJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import { ActivityLog, ActivityLogDto } from '../../types/ActivityLogTypes';
import activityFixture from './__fixtures__/activityLogs.json';

/**
 * Fetches the signed-in user's activity log, newest first.
 */
export async function getActivityLogs(signal?: AbortSignal): Promise<ActivityLog[]> {
    // While the endpoint is being built, serve the sample response instead.
    const dto = USE_MOCK_DATA
        ? (activityFixture as ActivityLogDto[])
        : await getJson<ActivityLogDto[]>('/api/activity-logs', signal)

    return (dto ?? []).map(toActivityLog)
}

function toActivityLog(dto: ActivityLogDto): ActivityLog {
    return {
        id: String(dto.log_id),
        title: dto.title,
        description: dto.description,
        // The entity stores date and time separately; the UI wants one instant.
        createdAt: `${dto.date}T${dto.time.length === 5 ? `${dto.time}:00` : dto.time}Z`,
        category: dto.category,
    }
}
