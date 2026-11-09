import { useEffect, useState } from 'react';
import { MapStyle } from '../types/GISTypes';
import { withoutMapLabels } from '../utils/mapLabels';

// Fetched once per style for the whole app, so every visit to a farm list
// reuses it instead of downloading the style again
const cache: Record<string, string> = {}

/**
 * The given map style without its place and road names, for a small map
 * card. `style` is null while it loads; `failed` is true when it can't be
 * fetched (no signal), so the card can say so instead of showing a blank box.
 */
export function useLabelFreeMapStyle(mapStyle: MapStyle) {
    const source = mapStyle.URL
    const [style, setStyle] = useState<string | null>(cache[source] ?? null)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        if (cache[source]) {
            setStyle(cache[source])
            return
        }
        let cancelled = false
        setStyle(null)
        setFailed(false)
        // The plain style used without a MapTiler key is JSON already
        const text = source.trim().startsWith('{')
            ? Promise.resolve(source)
            : fetch(source).then((response) => {
                if (!response.ok) throw new Error(`Map style ${response.status}`)
                return response.text()
            })
        text
            .then((json) => {
                cache[source] = withoutMapLabels(json)
                if (!cancelled) setStyle(cache[source])
            })
            .catch(() => {
                if (!cancelled) setFailed(true)
            })
        return () => {
            cancelled = true
        }
    }, [source])

    return { style, failed }
}
