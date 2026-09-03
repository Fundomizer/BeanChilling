/**
 * Activity log contracts.
 *
 * The DTO matches the `ActivityLog` entity the admin client already defines
 * (log_id, user_id, farm_id, title, description, date, time), so the backend
 * does not need a new table - only a route that serves the signed-in user's rows.
 */

export type ActivityLog = {
    id: string
    title: string
    description: string
    /** ISO 8601, assembled from the entity's separate date and time fields. */
    createdAt: string
    /** Optional. Drives the row icon; falls back to a generic glyph. */
    category?: string
}

// --- Wire format -----------------------------------------------------------

export type ActivityLogDto = {
    log_id: number
    user_id: number
    farm_id: number | null
    title: string
    description: string
    /** "2026-08-25" */
    date: string
    /** "08:12" */
    time: string
    /** Not on the entity yet. Send it to control the icon. */
    category?: string
}
