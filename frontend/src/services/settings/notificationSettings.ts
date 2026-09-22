import { getJson, sendJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import { NotificationSettings, NotificationSettingsDto } from '../../types/SettingsTypes';
import settingsFixture from './__fixtures__/notificationSettings.json';

/**
 * Reads the signed-in user's notification preferences.
 */
export async function getNotificationSettings(signal?: AbortSignal): Promise<NotificationSettings> {
    // While the endpoint is being built, serve the sample response instead.
    const dto = USE_MOCK_DATA
        ? (settingsFixture as NotificationSettingsDto)
        : await getJson<NotificationSettingsDto>('/api/settings/notifications', signal);

    return {
        enabled: dto.enabled,
        topics: dto.topics ?? [],
    };
}

/**
 * Persists the master switch.
 *
 * No-ops while USE_MOCK_API is set, so the toggle still feels live in
 * development without a server behind it.
 */
export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
    if (USE_MOCK_DATA) return;

    await sendJson('/api/settings/notifications', 'PATCH', { enabled });
}
