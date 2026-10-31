import { metersBetween } from './pinHitTest';

/**
 * When the all-farms map shows a farm as its name and when as its trees.
 *
 * A farm stays a name label until its trees are far enough apart on screen
 * to tell apart; before that they would only be a pile of pins on top of
 * each other, and the name says more. Coffee trees stand 2 to 3 m apart, so
 * that is usually very close in (zoom 20 or 21); a farm with trees spread
 * wider switches sooner.
 */

/** Below this, trees are never even loaded: the map is too far out. */
export const TREES_LOAD_FROM_ZOOM = 14

/** Where a tapped farm is flown to while its trees load. */
export const FARM_FOCUS_ZOOM = 17

/** The closest the map may zoom to fit a farm's trees (the map allows 24). */
export const FARM_FIT_MAX_ZOOM = 21

/** A tree pin is 36dp across; pins this far apart (centre to centre) still read as separate. */
const PIN_SPACING_DP = 26
const EARTH_CIRCUMFERENCE_M = 40075016.686
const WORLD_AT_ZOOM_0 = 512

/**
 * The zoom from which this farm's trees stand apart on screen: where the
 * typical gap to a neighbour (the closer quarter, so most pins are clear)
 * covers a pin's width.
 */
export function legibleZoom(coordinates: [number, number][]): number {
    if (coordinates.length < 2) return 16
    const nearest = coordinates.map((point, i) => {
        let best = Infinity
        coordinates.forEach((other, j) => {
            if (i !== j) best = Math.min(best, metersBetween(point, other))
        })
        return best
    }).sort((a, b) => a - b)
    const gap = Math.max(nearest[Math.floor(nearest.length / 4)], 0.5)
    const latitude = coordinates[0][1]
    const metresPerDpAtZoom0 = (EARTH_CIRCUMFERENCE_M * Math.cos((latitude * Math.PI) / 180)) / WORLD_AT_ZOOM_0
    const zoom = Math.log2((metresPerDpAtZoom0 * PIN_SPACING_DP) / gap)
    return Math.min(Math.max(zoom, 16), FARM_FIT_MAX_ZOOM)
}

/** Farms whose trees to load: the tapped one, and all of them once fairly close in. */
export function farmsToLoad(farmIds: string[], zoom: number, selectedId: string | null): string[] {
    if (zoom >= TREES_LOAD_FROM_ZOOM) return farmIds
    return selectedId && farmIds.includes(selectedId) ? [selectedId] : []
}

/** Farms drawn as trees rather than a name: loaded, and close enough in to read. */
export function farmsShowingTrees(
    treesByFarm: Record<string, { coordinates: [number, number] }[]>,
    zoom: number,
): string[] {
    return Object.entries(treesByFarm)
        .filter(([, trees]) => trees.length > 0 && zoom >= legibleZoom(trees.map((tree) => tree.coordinates)) - 0.25)
        .map(([farmId]) => farmId)
}
