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
        // Older entries say "plant"; the app says "tree" everywhere (QA 2026-11-09, U11)
        const headline = log.title.slice(0, at).trim().replace(/^New plant added$/, 'New tree added')
        const subject = log.title.slice(at + separator.length).trim()
        // Older harvest titles were written "240kg"; the rest of the app spaces units
        if (headline && subject) return { headline, detail: subject.replace(/^([\d.,]+)(kg|g|lb|lbs)$/, '$1 $2') }
    }
    return { headline: log.title, detail: log.description }
}

/** What happened on the farms, as opposed to account events (sign-ins, password changes). */
const FARM_EVENT_CATEGORIES = new Set(['farm', 'tree', 'record', 'harvest'])

/**
 * Home's Recent activity shows only farm events: a sign-in on the owner's own
 * phone isn't news, and a row of "User Logged In" pushed the trees and
 * harvests out of sight. The full Activity log still lists everything.
 */
export function farmEvents<T extends { category?: string }>(logs: T[]): T[] {
    return logs.filter((log) => FARM_EVENT_CATEGORIES.has(log.category ?? ''))
}

/** The backend's account titles, as the app says them. */
const ACCOUNT_TITLES: Record<string, string> = {
    'User Logged In': 'Signed in',
    'User Logged Out': 'Signed out',
    'User Registered': 'Account created',
    'Password Changed': 'Password changed',
    'Profile Updated': 'Profile updated',
    'Failed Login Attempt': 'Failed sign-in attempt',
}

/**
 * The two lines of a row in the full Activity log: the headline as on Home,
 * the backend's Title Case account titles in the app's sentence case, and
 * the description (which says more than the title's subject) as the detail.
 * Account rows have no detail: "Successful login." only repeats "Signed in".
 */
export function activityLogLines(log: { title: string; description: string }): { headline: string; detail: string } {
    const mapped = ACCOUNT_TITLES[log.title.trim()]
    if (mapped) return { headline: mapped, detail: '' }
    const { headline, detail } = activityPreviewLines(log)
    const description = log.description.trim().replace(/\.$/, '')
    return { headline, detail: description || detail }
}
