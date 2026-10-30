type LngLat = [number, number]
type Point = [number, number]

/** How far from a pin's centre a tap still counts, in dp: a 48dp target, Android's minimum. */
export const PIN_HIT_RADIUS = 24

const EARTH_RADIUS_M = 6371000

/** Distance on the ground between two [lng, lat] points; exact enough across a farm. */
export function metersBetween([lng1, lat1]: LngLat, [lng2, lat2]: LngLat): number {
    const toRad = Math.PI / 180
    const x = (lng2 - lng1) * toRad * Math.cos(((lat1 + lat2) / 2) * toRad)
    const y = (lat2 - lat1) * toRad
    return Math.hypot(x, y) * EARTH_RADIUS_M
}

/** The candidate whose on-screen point is nearest the tap, if any is within `radius`. */
export function nearestOnScreen<T>(candidates: { item: T; point: Point }[], tap: Point, radius: number): T | null {
    let best: T | null = null
    let bestDistance = radius
    for (const { item, point } of candidates) {
        const distance = Math.hypot(point[0] - tap[0], point[1] - tap[1])
        if (distance <= bestDistance) {
            best = item
            bestDistance = distance
        }
    }
    return best
}

/** The one of `items` whose point is closest to `to`; the first when there's no `to`. */
export function nearestTo<T>(items: T[], pointOf: (item: T) => LngLat | undefined, to: LngLat | undefined): T | undefined {
    if (!to) return items[0];
    let best: T | undefined;
    let bestDistance = Infinity;
    for (const item of items) {
        const point = pointOf(item);
        if (!point) continue;
        const distance = metersBetween(point, to);
        if (distance < bestDistance) {
            best = item;
            bestDistance = distance;
        }
    }
    return best ?? items[0];
}
