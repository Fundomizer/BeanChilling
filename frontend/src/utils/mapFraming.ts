/** MapLibre's tiles are 512 px wide, and the world is one tile at zoom 0. */
const WORLD_AT_ZOOM_0 = 512

/**
 * Where to point a map so every one of these [lng, lat] points is in view:
 * the middle of their spread, at the closest zoom whose view still fits it
 * inside `view` (in dp) less `margin` on each side. Close enough for a spread
 * of a few kilometres, where latitude stretch hardly matters. One point (or
 * none) opens at `singleZoom`.
 */
export function frameCoordinates(
    points: [number, number][],
    view: { width: number; height: number },
    margin: { x: number; y: number },
    singleZoom = 14,
): { centre: [number, number] | undefined; zoom: number } {
    if (points.length === 0) return { centre: undefined, zoom: singleZoom }

    const lngs = points.map((point) => point[0])
    const lats = points.map((point) => point[1])
    const lngSpan = Math.max(...lngs) - Math.min(...lngs)
    const latSpan = Math.max(...lats) - Math.min(...lats)
    const centre: [number, number] = [
        (Math.min(...lngs) + Math.max(...lngs)) / 2,
        (Math.min(...lats) + Math.max(...lats)) / 2,
    ]
    if (lngSpan === 0 && latSpan === 0) return { centre, zoom: singleZoom }

    // dp per degree the view can spare in each direction; the tighter one wins
    const fitX = lngSpan > 0 ? Math.max(view.width - 2 * margin.x, 1) / lngSpan : Infinity
    const fitY = latSpan > 0 ? Math.max(view.height - 2 * margin.y, 1) / latSpan : Infinity
    const zoom = Math.log2((Math.min(fitX, fitY) * 360) / WORLD_AT_ZOOM_0)
    return { centre, zoom: Math.max(3, Math.min(singleZoom, zoom)) }
}
