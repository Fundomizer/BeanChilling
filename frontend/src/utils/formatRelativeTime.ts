const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

/**
 * Renders an ISO timestamp as the relative strings the designs use.
 *
 * long  - "2 hours ago", "1 day ago", "1 week ago"  (the activity log screen)
 * short - "2h ago", "Yesterday", "2 days ago"       (the dashboard preview)
 *
 * Formatted here rather than on the server so the value does not go stale while
 * the screen is open.
 */
export function formatRelativeTime(
    iso: string,
    now: number = Date.now(),
    length: 'long' | 'short' = 'long',
): string {
    const then = Date.parse(iso)
    if (Number.isNaN(then)) return ''

    const elapsed = Math.max(0, now - then)

    if (elapsed < MINUTE) return 'just now'
    if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m ago`

    if (elapsed < DAY) {
        const hours = Math.floor(elapsed / HOUR)
        return length === 'short' ? `${hours}h ago` : plural(hours, 'hour')
    }

    if (elapsed < WEEK) {
        const days = Math.floor(elapsed / DAY)
        if (length === 'short' && days === 1) return 'Yesterday'
        return plural(days, 'day')
    }

    return plural(Math.floor(elapsed / WEEK), 'week')
}

function plural(value: number, unit: string): string {
    return `${value} ${unit}${value === 1 ? '' : 's'} ago`
}
