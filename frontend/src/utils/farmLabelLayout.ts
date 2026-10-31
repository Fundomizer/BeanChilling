/**
 * Which farms on a map get their full "Farm name · CODE" label, and which
 * shrink to a small pin, so labels never sit on top of each other. Farms a
 * few hundred metres apart (several in and around Baguio) drew their labels
 * over one another, hiding names.
 *
 * Labels are placed in priority order -- the farm the user picked, then the
 * farms with the most trees -- and one that would overlap a label or pin
 * already placed becomes a pin. Zooming in spreads the farms out, so the
 * screen works this out again at every zoom. A pin is tapped like a label.
 */

import { Farm } from '../types/FarmTypes';

/** MapLibre's tiles are 512 px wide; the world is one tile at zoom 0. */
const WORLD_AT_ZOOM_0 = 512

/** Sizes in dp, matching FarmPinMarker: 13dp text, 16dp icon, its padding. */
const LABEL_HEIGHT = 26
const LABEL_CHROME = 6 + 16 + 4 + 10
const CHAR_WIDTH = 7.4
export const COMPACT_PIN_SIZE = 28
/** Room left between two labels, so their shadows don't touch either. */
const GAP = 4

export type LabelFarm = {
    id: string
    name: string
    code?: string
    coordinates: [number, number]
    /** Bigger farms win a crowded spot. */
    treeCount?: number
}

type Box = { left: number; right: number; top: number; bottom: number }

/** Where a [lng, lat] lands on the world map at this zoom, in dp (Web Mercator). */
export function projectToPoints([lng, lat]: [number, number], zoom: number): { x: number; y: number } {
    const size = WORLD_AT_ZOOM_0 * 2 ** zoom
    const sin = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180)
    return {
        x: ((lng + 180) / 360) * size,
        y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
    }
}

/** How wide a farm's label pill draws, roughly; a larger font size widens it. */
export function labelWidth(name: string, code: string | undefined, fontScale = 1): number {
    const text = code ? `${name} · ${code}` : name
    return LABEL_CHROME + text.length * CHAR_WIDTH * fontScale
}

function centredBox(x: number, y: number, width: number, height: number): Box {
    return { left: x - width / 2 - GAP, right: x + width / 2 + GAP, top: y - height / 2 - GAP, bottom: y + height / 2 + GAP }
}

function overlaps(a: Box, b: Box): boolean {
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

/** The ids of the farms that keep their full label at this zoom; the rest are pins. */
export function farmsWithLabels(
    farms: LabelFarm[],
    zoom: number,
    selectedId: string | null = null,
    fontScale = 1,
): Set<string> {
    const ordered = [...farms].sort((a, b) =>
        Number(b.id === selectedId) - Number(a.id === selectedId)
        || (b.treeCount ?? 0) - (a.treeCount ?? 0)
        || a.name.localeCompare(b.name))

    const placed: Box[] = []
    const labelled = new Set<string>()
    for (const farm of ordered) {
        const { x, y } = projectToPoints(farm.coordinates, zoom)
        const label = centredBox(x, y, labelWidth(farm.name, farm.code, fontScale), LABEL_HEIGHT * fontScale)
        // The picked farm always shows its name, whatever it covers
        if (farm.id === selectedId || !placed.some((box) => overlaps(box, label))) {
            placed.push(label)
            labelled.add(farm.id)
        } else {
            placed.push(centredBox(x, y, COMPACT_PIN_SIZE, COMPACT_PIN_SIZE))
        }
    }
    return labelled
}

/** The located farms in the shape the label layout takes. */
export function toLabelFarms(farms: Farm[]): LabelFarm[] {
    return farms
        .filter((farm) => farm.coordinates)
        .map((farm) => ({
            id: farm.id,
            name: farm.name,
            code: farm.code,
            coordinates: farm.coordinates as [number, number],
            treeCount: Number(farm.treeCount.replace(/,/g, '')) || 0,
        }))
}
