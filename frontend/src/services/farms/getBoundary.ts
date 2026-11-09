import { getJson, sendJson } from '../apiClient';

/** A closed ring of [lng, lat] corners, first corner repeated last (GeoJSON order). */
export type BoundaryRing = [number, number][]

export type FarmBoundary = {
    /** null while the farm has no trees and the owner hasn't drawn one. */
    polygon: BoundaryRing | null
    /** true when the owner drew it; false when it is the automatic 15 m outline around the trees. */
    edited: boolean
    /** The pieces of the outline this farm keeps where outlines overlap: the ground nearer its own trees than a neighbour's. Absent with no outline. */
    claimed?: BoundaryRing[]
}

/** The farm's outline (GET /api/farms/<id>/boundary). Readable without an account. */
export async function getFarmBoundary(farmId: string, signal?: AbortSignal): Promise<FarmBoundary> {
    return (await getJson<FarmBoundary>(`/api/farms/${farmId}/boundary`, signal)) ?? { polygon: null, edited: false }
}

/** Saves the corners the owner tapped (PUT). At least 3 different corners; the server closes the ring. */
export async function saveFarmBoundary(farmId: string, corners: [number, number][]): Promise<FarmBoundary> {
    return (await sendJson<FarmBoundary>(`/api/farms/${farmId}/boundary`, 'PUT', { polygon: corners })) as FarmBoundary
}

/** Back to the automatic outline (DELETE). */
export async function resetFarmBoundary(farmId: string): Promise<FarmBoundary> {
    return (await sendJson<FarmBoundary>(`/api/farms/${farmId}/boundary`, 'DELETE')) as FarmBoundary
}
