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

/**
 * Looks a single tree up by id -- what scanning its QR code needs
 * (GET /api/coffee-trees/<id>). Not scoped to a farm: the code only encodes
 * the tree's id (`TREE-<id>`), not which farm it belongs to.
 */
export async function getCoffeeTreeById(treeId: string | number, signal?: AbortSignal): Promise<CoffeeTree> {
    return toCoffeeTree(await getJson<CoffeeTreeJSON>(`/api/coffee-trees/${treeId}`, signal))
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

/** Dropbox paths of photos retaken while editing, from uploadTreePhoto(). */
export type RetakenPhotos = {
    treePhotoPath?: string
    leafPhotoPath?: string
}

/**
 * Saves an existing tree's edits (PATCH /api/farms/<farmId>/coffee-trees/<id>).
 * Thesis Figure 15 ("Edit Coffee Plants"): a documented plant can be edited,
 * have its photos retaken, or deleted -- not just added.
 *
 * A photo that wasn't retaken isn't sent, so the one already saved stays.
 * Returns the tree as saved, whose photo URLs change when a photo does.
 */
export async function saveCoffeeTree(coffee: CoffeeTree, photos: RetakenPhotos = {}): Promise<CoffeeTree> {
    const body = {
        name: coffee.name,
        type: coffee.coffeeType,
        date_planted: toIsoDate(coffee.datePlanted),
        lng: coffee.coordinates[0],
        lat: coffee.coordinates[1],
        ...(photos.treePhotoPath && { tree_photo_path: photos.treePhotoPath }),
        ...(photos.leafPhotoPath && { leaf_photo_path: photos.leafPhotoPath }),
    }
    const dto = await sendJson<CoffeeTreeJSON>(`/api/farms/${coffee.farmId}/coffee-trees/${coffee.id}`, 'PATCH', body)
    return toCoffeeTree(dto as CoffeeTreeJSON)
}

/** Deletes a documented tree (DELETE /api/farms/<farmId>/coffee-trees/<id>). */
export async function deleteCoffeeTree(coffee: CoffeeTree): Promise<void> {
    await sendJson(`/api/farms/${coffee.farmId}/coffee-trees/${coffee.id}`, 'DELETE')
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
        datePlanted: new Date(raw.datePlanted),
        dateDocumented: new Date(raw.dateDocumented),
    };
}
