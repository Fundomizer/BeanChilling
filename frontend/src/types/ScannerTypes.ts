/** Mirrors POST /api/leaf-classifications' response body. `validated` and
 * `notes` travel with whichever model checkpoint the backend has loaded, so
 * the UI always shows the right disclaimer without hardcoding one here. */
export type LeafClassification = {
    variety: 'arabica' | 'robusta'
    confidence: number
    validated: boolean
    notes: string
}
