/**
 * Notification contracts.
 *
 * As with the dashboard, the `*Dto` types mirror the JSON the Flask API sends
 * (snake_case) and the plain types are what components consume (camelCase).
 * services/notifications/getNotifications.ts maps between them.
 */

/**
 * What a notification is about. Drives the badge colour and glyph through the
 * registry in assets/notificationCategories.ts.
 *
 * Typed as a plain string rather than a closed union so a category the backend
 * adds before the app knows about it still renders, with a neutral fallback.
 */
export type NotificationCategory = string

export type AppNotification = {
    id: string
    category: NotificationCategory
    title: string
    body: string
    /** ISO 8601. Formatted to "2m ago" in the UI so it does not go stale. */
    createdAt: string
    read: boolean
}

// --- Wire format -----------------------------------------------------------

export type AppNotificationDto = {
    id: string
    category: string
    title: string
    body: string
    created_at: string
    read: boolean
}
