/**
 * The time-of-day greeting shown above the user's name.
 *
 * Computed on the device rather than sent by the backend: it depends on the
 * reader's local clock, not on any stored data. `now` is injectable so the
 * behaviour can be checked without waiting for the afternoon.
 */
export function greetingForTime(now: number = Date.now()): string {
    const hour = new Date(now).getHours()

    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
}
