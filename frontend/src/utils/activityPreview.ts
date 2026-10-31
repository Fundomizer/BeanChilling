/**
 * The two lines the dashboard's Recent Activity rows show: a short headline
 * and, under it, what it was about ("New plant added" / "Robusta 1").
 *
 * The backend writes most titles as "<what happened> - <subject>", so the
 * split is at the first " - ". Entries with no subject in the title ("User
 * Logged In") show their description underneath instead, so every row has a
 * second line.
 */
export function activityPreviewLines(log: { title: string; description: string }): {
    headline: string
    detail: string
} {
    const separator = ' - '
    const at = log.title.indexOf(separator)
    if (at > 0) {
        const headline = log.title.slice(0, at).trim()
        const subject = log.title.slice(at + separator.length).trim()
        if (headline && subject) return { headline, detail: subject }
    }
    return { headline: log.title, detail: log.description }
}

/** What happened on the farms, as opposed to account events (sign-ins, password changes). */
const FARM_EVENT_CATEGORIES = new Set(['farm', 'tree', 'record', 'harvest', 'inquiry'])

/**
 * Home's Recent activity shows only farm events: a sign-in on the owner's own
 * phone isn't news, and a row of "User Logged In" pushed the trees and
 * harvests out of sight. The full Activity log still lists everything.
 */
export function farmEvents<T extends { category?: string }>(logs: T[]): T[] {
    return logs.filter((log) => FARM_EVENT_CATEGORIES.has(log.category ?? ''))
}
