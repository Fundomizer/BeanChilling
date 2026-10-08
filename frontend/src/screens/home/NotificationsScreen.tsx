import { useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import ListScreen from '../../components/common/ListScreen';
import ListRow from '../../components/common/ListRow';
import { useNotifications } from '../../hooks/useNotifications';
import { AppNotification } from '../../types/NotificationTypes';
import { resolveActivityIcon } from '../../assets/activityCategories';
import { formatRelativeTime } from '../../utils/formatRelativeTime';
import { COLORS } from '../../styles/theme';

/** The badge behind each row's glyph, by what the notification is about. */
const BADGE_BY_TOPIC: Record<AppNotification['topic'], string> = {
    harvest: COLORS.dotHarvest,
    farm: COLORS.dotGrowth,
    security: COLORS.negative,
}

/**
 * Where the bell on Home leads (thesis Figures 8 and 28): the important alerts
 * and updates for this user, newest first.
 */
export default function NotificationsScreen() {
    const navigation = useNavigation()
    const { data, items, loading, error, reload, seenLogId, markAllRead } = useNotifications()

    // What was already read when the page opened. Opening it reads everything,
    // but the entries that were new keep their marker for this visit.
    const seenOnOpen = useRef<number | null>(null)

    useEffect(() => {
        if (!data?.enabled || seenLogId === null) return
        if (seenOnOpen.current === null) seenOnOpen.current = seenLogId
        markAllRead()
    }, [data, seenLogId, markAllRead])

    const enabled = data?.enabled ?? true
    const footerText = !enabled
        ? 'Notifications are turned off. You can turn them on in Settings.'
        : items.length === 0
            ? 'You have no notifications yet.'
            : 'You are all updated!'

    return (
        <ListScreen<AppNotification>
            title="Notifications"
            onBack={() => navigation.goBack()}
            items={data ? items : null}
            loading={loading}
            error={error}
            onRetry={reload}
            keyExtractor={(item) => item.id}
            footerText={footerText}
            renderItem={(item) => (
                <ListRow
                    title={item.title}
                    body={item.description}
                    meta={formatRelativeTime(item.createdAt)}
                    icon={resolveActivityIcon(item.category)}
                    badgeColor={BADGE_BY_TOPIC[item.topic]}
                    iconColor={COLORS.onTabBar}
                    unread={seenOnOpen.current !== null && item.logId > seenOnOpen.current}
                />
            )}
        />
    )
}
