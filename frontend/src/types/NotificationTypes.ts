/**
 * Notification contracts (thesis Figures 8 and 28: the bell on Home opens a
 * page of important alerts and updates).
 *
 * The backend builds these from the activity log, so an entry carries the same
 * fields plus the settings topic it belongs to.
 */

export type NotificationTopic = 'harvest' | 'farm' | 'security'

export type AppNotification = {
    id: string
    /** The activity log row behind it. Ids only grow, so "newer than the last one seen" means unread. */
    logId: number
    title: string
    description: string
    /** ISO 8601, assembled from the entry's separate date and time fields. */
    createdAt: string
    /** Drives the row's icon. */
    category: string
    topic: NotificationTopic
}

export type NotificationFeed = {
    /** False when the user has switched notifications off in Settings. */
    enabled: boolean
    items: AppNotification[]
}

// --- Wire format -----------------------------------------------------------

export type NotificationDto = {
    log_id: number
    title: string
    description: string
    date: string
    time: string
    category: string
    topic: NotificationTopic
}

export type NotificationFeedDto = {
    enabled: boolean
    items: NotificationDto[]
}
