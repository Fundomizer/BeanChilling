/**
 * Which farms' trees the all-farms map draws. Zoomed out, a farm is one label
 * and its trees would be a blur of pins on top of each other, so none show;
 * the farm the user tapped always shows its trees, and close in (about 300 m
 * across the screen, where trees a few metres apart separate) every farm does.
 */
export const TREES_FROM_ZOOM = 16

/** Where a tapped farm is flown to while its trees load. */
export const FARM_FOCUS_ZOOM = 17

/**
 * How close the map may zoom to fit a farm's trees. Coffee trees stand about
 * 2 to 3 m apart; their 36dp pins only separate from about zoom 20 to 21.
 */
export const FARM_FIT_MAX_ZOOM = 21

export function farmsShowingTrees(farmIds: string[], zoom: number, selectedId: string | null): string[] {
    if (zoom >= TREES_FROM_ZOOM) return farmIds
    return selectedId && farmIds.includes(selectedId) ? [selectedId] : []
}
