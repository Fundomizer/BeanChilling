/**
 * Renders an ISO date the way the harvesting designs do: MM/DD/YYYY.
 *
 * Returns the input untouched when it is blank or not an ISO date, so a
 * half-entered value still shows.
 */
export function formatHarvestDate(iso: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
    if (!match) return iso

    const [, year, month, day] = match
    return `${month}/${day}/${year}`
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-05-18" -> "May 18", the redesign's day-and-month form. */
export function formatDayMonth(iso: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
    if (!match) return iso
    return `${SHORT_MONTHS[Number(match[2]) - 1]} ${Number(match[3])}`
}

/** "2026-05-18" -> "May 18, 2026", how the roaster screens date a harvest. */
export function formatLongDate(iso: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
    if (!match) return iso
    return `${formatDayMonth(iso)}, ${match[1]}`
}

/**
 * A harvest season's dates: "May 6" for a one-day season, "Apr 20 – May 18"
 * otherwise, with ", 2026" after it when `withYear` is set.
 */
export function formatSeasonSpan(start: string, end: string, withYear = false): string {
    const span = start === end ? formatDayMonth(start) : `${formatDayMonth(start)} – ${formatDayMonth(end)}`
    return withYear ? `${span}, ${end.slice(0, 4)}` : span
}

/**
 * "in about 6 months" from `today` to an ISO date; "in about a month" or
 * "this month" when it is close, and "" once it has passed.
 */
export function timeUntil(iso: string, today: Date = new Date()): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
    if (!match) return ''
    const months = (Number(match[1]) - today.getFullYear()) * 12 + (Number(match[2]) - 1 - today.getMonth())
    if (months < 0) return ''
    if (months === 0) return 'this month'
    return months === 1 ? 'in about a month' : `in about ${months} months`
}

/** "22:42" -> "10:42 PM"; '' stays ''. */
export function formatClock(time: string | undefined | null): string {
    const match = /^(\d{1,2}):(\d{2})/.exec(time ?? '')
    if (!match) return ''
    const hours = Number(match[1])
    return `${hours % 12 === 0 ? 12 : hours % 12}:${match[2]} ${hours < 12 ? 'AM' : 'PM'}`
}

/** "Nov 11, 2026 · 10:42 PM", or the date alone for a record with no time. */
export function formatDateTime(iso: string, time?: string | null): string {
    const clock = formatClock(time)
    return clock ? `${formatLongDate(iso)} · ${clock}` : formatLongDate(iso)
}
