const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

/**
 * Renders an ISO timestamp as the relative strings the designs use:
 * "2m ago", "1 day ago", "4 days ago", "1 week ago".
 *
 * Formatted here rather than on the server so the value does not go stale while
 * the screen is open.
 */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
    const then = Date.parse(iso)
    if (Number.isNaN(then)) return ''

    const elapsed = Math.max(0, now - then)

    if (elapsed < MINUTE) return 'just now'
    if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m ago`
    if (elapsed < DAY) return plural(Math.floor(elapsed / HOUR), 'hour')
    if (elapsed < WEEK) return plural(Math.floor(elapsed / DAY), 'day')

    return plural(Math.floor(elapsed / WEEK), 'week')
}

function plural(value: number, unit: string): string {
    return `${value} ${unit}${value === 1 ? '' : 's'} ago`
}
