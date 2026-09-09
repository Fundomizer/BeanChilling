/**
 * Notification category registry.
 *
 * The backend sends a category string; this maps it to the badge colour and
 * glyph the designs use. Adding a category is one line here.
 *
 * Colours sampled from Figma frames 511:64 (farmer) and 635:4235 (roaster).
 */
export type NotificationStyle = {
    color: string
    icon: string
}

export const NOTIFICATION_CATEGORIES: Record<string, NotificationStyle> = {
    weather: { color: '#5C81B8', icon: 'weather-pouring' },
    farmActivity: { color: '#F3CF68', icon: 'sprout' },
    harvest: { color: '#346537', icon: 'barley' },
    yield: { color: '#F07F53', icon: 'chart-bar' },
    partnership: { color: '#5C81B8', icon: 'account-multiple' },
    message: { color: '#F3CF68', icon: 'message-text' },
}

/** Neutral styling for a category the app has not been taught yet. */
const FALLBACK: NotificationStyle = { color: '#B2947B', icon: 'bell-outline' }

export function resolveNotificationStyle(category: string): NotificationStyle {
    return NOTIFICATION_CATEGORIES[category] ?? FALLBACK
}
