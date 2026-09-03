import { getJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import { AppNotification, AppNotificationDto } from '../../types/NotificationTypes';
import notificationsFixture from './__fixtures__/notifications.json';

/**
 * Fetches the signed-in user's notifications, newest first.
 *
 * The same endpoint serves every role - the farmer and roaster designs differ
 * only in which categories come back.
 */
export async function getNotifications(signal?: AbortSignal): Promise<AppNotification[]> {
    // While the endpoint is being built, serve the sample response instead.
    const dto = USE_MOCK_DATA
        ? (notificationsFixture as AppNotificationDto[])
        : await getJson<AppNotificationDto[]>('/api/notifications', signal)

    return (dto ?? []).map(toNotification)
}

function toNotification(dto: AppNotificationDto): AppNotification {
    return {
        id: dto.id,
        category: dto.category,
        title: dto.title,
        body: dto.body,
        createdAt: dto.created_at,
        read: dto.read,
    }
}
