/**
 * "2026-09-21" for a Date, using the calendar day on the device.
 *
 * Not toISOString().slice(0, 10): that is the UTC day, which is the day
 * *before* for the first hours after midnight anywhere east of UTC -- in the
 * Philippines (UTC+8) a harvest logged at 6 AM would be saved as yesterday.
 */
export function toIsoDate(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * The inverse: a Date at local midnight on the day an ISO string names, so a
 * date picker opens on that day. new Date("2026-09-21") is UTC midnight, which
 * is the previous evening anywhere west of UTC.
 */
export function fromIsoDate(iso: string): Date {
    const [year, month, day] = iso.split('-').map(Number)
    return new Date(year, month - 1, day)
}
