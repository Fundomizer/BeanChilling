/** Mirrors POST /api/leaf-classifications' response body. `validated` and
 * `notes` travel with whichever model checkpoint the backend has loaded, so
 * the UI always shows the right disclaimer without hardcoding one here. */
export type LeafClassification = {
    variety: 'arabica' | 'robusta'
    confidence: number
    validated: boolean
    notes: string
    /** The server's quick "does this look like foliage at all" check. Absent
     * from servers older than v0.3.0, so treat missing as "no answer". */
    plausible_leaf?: boolean
    vegetation_fraction?: number | null
    /** Every class's score, highest first (adviser feedback #1). A retrained
     * model may add a non-variety class such as "not_coffee_leaf". Absent from
     * older servers. */
    scores?: { label: string; score: number }[]
    /** True when the model's own "not a coffee leaf" class won. */
    not_coffee_leaf?: boolean
}
