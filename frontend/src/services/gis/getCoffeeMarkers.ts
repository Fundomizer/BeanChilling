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

/** What the edit screen may change. Everything else on a tree is the server's. */
export type CoffeeTreeEdits = {
    name: string
    coffeeType: CoffeeTree['coffeeType']
    datePlanted: Date
    healthStatus: CoffeeTree['healthStatus']
    notes?: string
}

/**
 * Saves edits to a tree that is already documented
 * (PATCH /api/farms/<farmId>/coffee-trees/<id>).
 *
 * TODO the backend has no PATCH route yet -- editing a documented tree was
 * left out of the thesis's "Build tree profile" use case, which only covers
 * creation. Until it exists this call fails and the form says so. The body
 * deliberately reuses createCoffeeTree's field names so the route can share
 * the same deserialiser.
 */
export async function updateCoffeeTree(
    farmId: CoffeeTree['farmId'],
    treeId: CoffeeTree['id'],
    edits: CoffeeTreeEdits,
): Promise<CoffeeTree> {
    const body = {
        name: edits.name,
        type: edits.coffeeType,
        date_planted: toIsoDate(edits.datePlanted),
        health_status: edits.healthStatus,
        notes: edits.notes,
    }
    const dto = await sendJson<CoffeeTreeJSON>(
        `/api/farms/${farmId}/coffee-trees/${treeId}`, 'PATCH', body,
    )
    return toCoffeeTree(dto as CoffeeTreeJSON)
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
