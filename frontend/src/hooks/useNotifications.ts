import { useCallback, useEffect, useMemo, useState } from 'react';
import { getNotifications } from '../services/notifications/getNotifications';
import { getSeenLogId, setSeenLogId } from '../services/notifications/notificationsSeen';
import { getSession } from '../services/auth/session';
import { NotificationFeed } from '../types/NotificationTypes';
import { useResource } from './useResource';

/**
 * The notification feed plus how much of it has been read.
 *
 * `unreadCount` lights the bell on Home; `markAllRead` is what opening the page
 * calls. `seenLogId` is where the reader was when they opened it, which the page
 * uses to mark the entries that were new to them.
 */
export function useNotifications() {
    const { data, loading, error, reload: reloadFeed } = useResource<NotificationFeed>(getNotifications, 'Could not load your notifications')
    const userId = getSession()?.user.user_id ?? null
    // null until read from the phone, so the bell doesn't flash "everything is new"
    const [seenLogId, setSeen] = useState<number | null>(null)

    useEffect(() => {
        if (userId === null) return
        getSeenLogId(userId).then(setSeen)
    }, [userId])

    const items = useMemo(() => data?.items ?? [], [data])
    const unreadCount = seenLogId === null ? 0 : items.filter((item) => item.logId > seenLogId).length

    const markAllRead = useCallback(() => {
        const newest = Math.max(0, ...items.map((item) => item.logId))
        if (userId === null || newest === 0) return
        setSeenLogId(userId, newest)
        setSeen(newest)
    }, [items, userId])

    // Stable, so it can be handed to useRefreshOnFocus
    const reload = useCallback(() => {
        reloadFeed()
        if (userId !== null) getSeenLogId(userId).then(setSeen)
    }, [reloadFeed, userId])

    return { data, loading, error, reload, items, unreadCount, seenLogId, markAllRead }
}
