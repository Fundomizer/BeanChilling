import { getJson } from '../apiClient';
import { AppNotification, NotificationDto, NotificationFeed, NotificationFeedDto } from '../../types/NotificationTypes';

/** The signed-in user's notifications, newest first. */
export async function getNotifications(signal?: AbortSignal): Promise<NotificationFeed> {
    const dto = await getJson<NotificationFeedDto>('/api/notifications', signal)
    return {
        enabled: dto?.enabled ?? true,
        items: (dto?.items ?? []).map(toNotification),
    }
}

function toNotification(dto: NotificationDto): AppNotification {
    return {
        id: String(dto.log_id),
        logId: dto.log_id,
        title: dto.title,
        description: dto.description,
        createdAt: `${dto.date}T${dto.time.length === 5 ? `${dto.time}:00` : dto.time}Z`,
        category: dto.category,
        topic: dto.topic,
    }
}
