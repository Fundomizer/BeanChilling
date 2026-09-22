import { getJson, sendJson } from "../apiClient";
import { CoffeeTree, CoffeeTreeJSON } from "../../types/GISTypes";
import { toIsoDate } from "../../utils/isoDate";

/**
 * Fetches the coffee trees documented under a farm.
 *
 * Real now (GET /api/farms/<farmId>/coffee-trees) -- no USE_MOCK_DATA branch,
 * matching getFarms.ts. Async, unlike its previous mock-only version, since
 * a real network call can't be synchronous; MapScreen's caller was updated
 * to await it accordingly.
 */
export async function getCoffeeMarkers(farmId: string, signal?: AbortSignal): Promise<CoffeeTree[]> {
    const dto = await getJson<CoffeeTreeJSON[]>(`/api/farms/${farmId}/coffee-trees`, signal)
    return (dto ?? []).map(toCoffeeTree);
}

/** What AddTreeSheet collects, plus the GPS pin the map tap already resolved. */
export type NewCoffeeTree = {
    name: string
    coffeeType: CoffeeTree['coffeeType']
    datePlanted: Date
    coordinates: [number, number] // [lng, lat]
    /** Paths in Dropbox, from uploadTreePhoto(); omitted when there is no photo. */
    treePhotoPath?: string
    leafPhotoPath?: string
}

/**
 * Creates a coffee tree under a farm (POST /api/farms/<farmId>/coffee-trees).
 * Returns the saved tree, including the id and QR code the backend assigns
 * -- callers should use this instead of building a CoffeeTree locally, since
 * a client-generated id/QR code would not match what is actually persisted.
 */
export async function createCoffeeTree(farmId: string, tree: NewCoffeeTree): Promise<CoffeeTree> {
    const body = {
        name: tree.name,
        type: tree.coffeeType,
        date_planted: toIsoDate(tree.datePlanted),
        lng: tree.coordinates[0],
        lat: tree.coordinates[1],
        tree_photo_path: tree.treePhotoPath,
        leaf_photo_path: tree.leafPhotoPath,
    }
    const dto = await sendJson<CoffeeTreeJSON>(`/api/farms/${farmId}/coffee-trees`, 'POST', body)
    return toCoffeeTree(dto as CoffeeTreeJSON)
}

/**
 * Saves an existing (already-created) CoffeeTree's edits. Not implemented
 * server-side yet -- no PATCH /api/farms/<farmId>/coffee-trees/<id> route
 * exists, since editing a documented tree isn't part of the thesis's "Build
 * tree profile" use case (creation is). Kept as a no-op rather than issuing
 * a request that would just fail.
 */
export function saveCoffeeTree(coffee: CoffeeTree) {
    // TODO implement an edit endpoint on the backend, then call it here
}

export function deleteCoffeeTree(coffeeID: string) {
    // TODO implement a delete endpoint on the backend, then call it here
}

/**
 * Convert a JSON read object into `CoffeeTree`
 * @param raw The JSON body containing the CoffeeTree object properties
 * @returns
 */
function toCoffeeTree(raw: CoffeeTreeJSON): CoffeeTree {
    return {
        ...raw,
        coordinates: [raw.coordinates[0], raw.coordinates[1]],
        coffeeType: raw.coffeeType as CoffeeTree['coffeeType'],
        healthStatus: raw.healthStatus as CoffeeTree['healthStatus'],
        datePlanted: new Date(raw.datePlanted),
        dateDocumented: new Date(raw.dateDocumented),
    };
}
