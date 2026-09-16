/**
 * Renders a date as "September 16, 2026".
 *
 * Accepts a Date or a parseable string: the tree records hold live Date
 * objects today and ISO strings once they come from the API, and round-tripping
 * a Date through a localised string loses the day entirely.
 */
export function formatDate(value: Date | string): string {
    const date = value instanceof Date ? value : new Date(value)

    // An unparseable value should read as blank rather than "Invalid Date"
    if (Number.isNaN(date.getTime())) return ''

    return date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });
}
