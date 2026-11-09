/**
 * The edits Edit farm boundary makes to an outline (Figma "Map · Edit
 * boundary"): an open ring of [lng, lat] corners, in order. Each returns a new
 * ring and leaves the one it was given alone.
 */
export type Corner = [number, number]

/** The ring without the repeated first corner the server sends to close it. */
export function openRing(ring: Corner[] | null | undefined): Corner[] {
    if (!ring || ring.length === 0) return []
    const [first, last] = [ring[0], ring[ring.length - 1]]
    return ring.length > 1 && first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : [...ring]
}

/** Moves one corner (a dragged handle). */
export function moveCorner(ring: Corner[], index: number, to: Corner): Corner[] {
    return ring.map((corner, i) => (i === index ? to : corner))
}

/** Halfway along the edge from corner `index` to the next one (the last edge closes the ring). */
export function edgeMidpoint(ring: Corner[], index: number): Corner {
    const a = ring[index]
    const b = ring[(index + 1) % ring.length]
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
}

/** Adds a corner right after corner `index`, or at the end when no corner is chosen. */
export function insertAfter(ring: Corner[], index: number | null, corner: Corner): Corner[] {
    if (index === null || index < 0 || index >= ring.length) return [...ring, corner]
    return [...ring.slice(0, index + 1), corner, ...ring.slice(index + 1)]
}

/** Removes one corner. */
export function removeCorner(ring: Corner[], index: number): Corner[] {
    return ring.filter((_, i) => i !== index)
}

/** Distance in metres from point p to the segment a-b, on a local flat projection. */
function offsetMetres(p: Corner, a: Corner, b: Corner): number {
    const perLng = 111320 * Math.cos((a[1] * Math.PI) / 180)
    const perLat = 110540
    const [px, py] = [(p[0] - a[0]) * perLng, (p[1] - a[1]) * perLat]
    const [bx, by] = [(b[0] - a[0]) * perLng, (b[1] - a[1]) * perLat]
    const length = bx * bx + by * by
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / length))
    return Math.hypot(px - t * bx, py - t * by)
}

function simplifyLine(points: Corner[], tolerance: number): Corner[] {
    if (points.length < 3) return points
    let farthest = 0
    let index = 0
    for (let i = 1; i < points.length - 1; i++) {
        const d = offsetMetres(points[i], points[0], points[points.length - 1])
        if (d > farthest) {
            farthest = d
            index = i
        }
    }
    if (farthest <= tolerance) return [points[0], points[points.length - 1]]
    const left = simplifyLine(points.slice(0, index + 1), tolerance)
    return [...left.slice(0, -1), ...simplifyLine(points.slice(index), tolerance)]
}

/**
 * Drops corners that barely change the shape (Douglas-Peucker, `tolerance`
 * metres). The automatic outline rounds every corner with many points; as
 * handles they would sit on top of each other.
 */
export function simplifyRing(ring: Corner[], tolerance = 4): Corner[] {
    if (ring.length <= 4) return ring
    // Split at the corner farthest from the first, so both halves are open lines
    let far = 1
    for (let i = 1; i < ring.length; i++) {
        if (offsetMetres(ring[i], ring[0], ring[0]) > offsetMetres(ring[far], ring[0], ring[0])) far = i
    }
    const first = simplifyLine(ring.slice(0, far + 1), tolerance)
    const second = simplifyLine([...ring.slice(far), ring[0]], tolerance)
    const result = [...first.slice(0, -1), ...second.slice(0, -1)]
    return result.length >= 3 ? result : ring
}

/** Whether a [lng, lat] point lies inside the ring (ray casting; the ring may be open or closed). */
export function pointInRing(point: Corner, ring: Corner[]): boolean {
    const corners = openRing(ring)
    if (corners.length < 3) return true
    const [x, y] = point
    let inside = false
    for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
        const [xi, yi] = corners[i]
        const [xj, yj] = corners[j]
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
    }
    return inside
}
