import { useCallback } from 'react';
import { NotificationSettings } from '../types/SettingsTypes';
import {
    getNotificationSettings,
    setNotificationsEnabled,
} from '../services/settings/notificationSettings';
import { useResource } from './useResource';

export function useNotificationSettings() {
    const { data, setData, loading, error, reload } = useResource<NotificationSettings>(
        getNotificationSettings,
        'Could not load your settings',
    )

    /**
     * Flips the switch immediately and writes through, restoring the previous
     * value if the write fails, so the control never feels laggy.
     */
    const toggle = useCallback(
        (next: boolean) => {
            setData((prev) => (prev ? { ...prev, enabled: next } : prev))
            setNotificationsEnabled(next).catch(() => {
                setData((prev) => (prev ? { ...prev, enabled: !next } : prev))
            })
        },
        [setData],
    )

    return { data, loading, error, reload, toggle }
}
