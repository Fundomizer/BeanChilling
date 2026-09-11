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
