import { getJson, sendJson, ServerUnreachableError } from "../apiClient";
import { getConnectivity } from "../offline/connectivity";
import { enqueue, TreeWriteBody } from "../offline/outbox";
import { keepPhoto } from "../offline/photoFiles";
import { sendOrQueue, WriteOutcome } from "../offline/sendOrQueue";
import { uploadTreePhoto } from "../photos/photoStorage";
import { CoffeeTree, CoffeeTreeJSON, TreeTraits } from "../../types/GISTypes";
import { LeafAttribute } from "../../constants/leafAttributes";
import { toIsoDate } from "../../utils/isoDate";
import { treeLabel } from "../../utils/treeDisplayId";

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
    datePlanted: Date | null
    coordinates: [number, number] // [lng, lat]
    /** Reverse-geocoded from `coordinates`; omitted wherever the geocoder found nothing. */
    address?: string
    leafAttributes?: LeafAttribute[]
    /** Paths in Dropbox, from uploadTreePhoto(); omitted when there is no photo. */
    treePhotoPath?: string
    leafPhotoPath?: string
    /** The leaf scan's Arabica share (0-100); left out without a scan */
    aiArabicaPct?: number
    /** False for "Not sure": the tree waits in Trees to confirm. Left out, the server counts it confirmed. */
    varietyConfirmed?: boolean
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
        date_planted: tree.datePlanted ? toIsoDate(tree.datePlanted) : null,
        // The phone's own date, so the record carries the owner's day
        date_documented: toIsoDate(new Date()),
        lng: tree.coordinates[0],
        lat: tree.coordinates[1],
        address: tree.address,
        leaf_attributes: tree.leafAttributes ?? [],
        tree_photo_path: tree.treePhotoPath,
        leaf_photo_path: tree.leafPhotoPath,
        ...varietyGuessBody(tree),
    }
    const dto = await sendJson<CoffeeTreeJSON>(`/api/farms/${farmId}/coffee-trees`, 'POST', body)
    return toCoffeeTree(dto as CoffeeTreeJSON)
}

/** The AI guess and "Not sure" as the API names them; left out when the tree had no scan. */
function varietyGuessBody(tree: Pick<NewCoffeeTree, 'aiArabicaPct' | 'varietyConfirmed'>) {
    return {
        ...(tree.aiArabicaPct !== undefined && { ai_arabica_pct: tree.aiArabicaPct }),
        ...(tree.varietyConfirmed !== undefined && { variety_confirmed: tree.varietyConfirmed }),
    }
}

/**
 * Confirms a tree's variety from Trees to confirm (PATCH, Figma 667:1751).
 * Confirming the AI's pick keeps the code; the other variety gives the tree
 * the next number of that variety (A001 becomes R013). Online only: the list
 * itself comes from the server, and Undo needs the answer straight away.
 */
export async function confirmTreeVariety(tree: CoffeeTree, variety: CoffeeTree['coffeeType']): Promise<CoffeeTree> {
    const dto = await sendJson<CoffeeTreeJSON>(`/api/farms/${tree.farmId}/coffee-trees/${tree.id}`, 'PATCH', {
        type: variety,
        variety_confirmed: true,
    })
    return toCoffeeTree(dto as CoffeeTreeJSON)
}

/**
 * Undo for confirmTreeVariety: back to the AI guess, unconfirmed, and with
 * its old code when the variety had changed (the server gives the old number
 * back unless another tree now holds it).
 */
export async function undoTreeVariety(before: CoffeeTree): Promise<CoffeeTree> {
    const dto = await sendJson<CoffeeTreeJSON>(`/api/farms/${before.farmId}/coffee-trees/${before.id}`, 'PATCH', {
        type: before.coffeeType,
        variety_confirmed: false,
        ...(before.treeNumber ? { tree_number: before.treeNumber } : {}),
    })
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
        date_planted: coffee.datePlanted ? toIsoDate(coffee.datePlanted) : null,
        date_documented: toIsoDate(coffee.dateDocumented),
        lng: coffee.coordinates[0],
        lat: coffee.coordinates[1],
        address: coffee.address,
        leaf_attributes: coffee.leafAttributes ?? [],
        ...traitsBody(coffee),
        ...(photos.treePhotoPath && { tree_photo_path: photos.treePhotoPath }),
        ...(photos.leafPhotoPath && { leaf_photo_path: photos.leafPhotoPath }),
    }
    const dto = await sendJson<CoffeeTreeJSON>(`/api/farms/${coffee.farmId}/coffee-trees/${coffee.id}`, 'PATCH', body)
    return toCoffeeTree(dto as CoffeeTreeJSON)
}

/**
 * Deletes a documented tree (DELETE /api/farms/<farmId>/coffee-trees/<id>).
 * Offline, the deletion waits in the outbox and the tree disappears from the
 * app's lists straight away.
 */
export async function deleteCoffeeTree(coffee: CoffeeTree): Promise<WriteOutcome> {
    return sendOrQueue(
        () => sendJson(`/api/farms/${coffee.farmId}/coffee-trees/${coffee.id}`, 'DELETE'),
        { kind: 'tree.delete', farmId: String(coffee.farmId), treeId: String(coffee.id), name: treeLabel(coffee) },
    )
}

/** The fields the API takes for a tree, from what the app holds. */
function treeBody(tree: Pick<CoffeeTree, 'name' | 'coffeeType' | 'datePlanted' | 'coordinates' | 'address' | 'leafAttributes'> & Partial<Pick<CoffeeTree, 'dateDocumented'>> & TreeTraits): TreeWriteBody {
    return {
        name: tree.name,
        type: tree.coffeeType,
        date_planted: tree.datePlanted ? toIsoDate(tree.datePlanted) : null,
        ...(tree.dateDocumented && { date_documented: toIsoDate(tree.dateDocumented) }),
        lng: tree.coordinates[0],
        lat: tree.coordinates[1],
        ...(tree.address && { address: tree.address }),
        leaf_attributes: tree.leafAttributes ?? [],
        ...traitsBody(tree),
    }
}

/** "More tree details" as the API names them; a field never set is left out. */
function traitsBody(tree: TreeTraits) {
    const fields = {
        height_cm: tree.heightCm,
        canopy_cm: tree.canopyCm,
        vigor: tree.vigor,
        first_flowering_months: tree.firstFloweringMonths,
        first_fruiting_months: tree.firstFruitingMonths,
        yield_per_tree_kg: tree.yieldPerTreeKg,
        notes: tree.notes,
    }
    return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
}

/** Photos as the camera left them (local file URIs), not uploaded yet. */
export type LocalPhotos = { tree?: string; leaf?: string }

async function keepPhotos(photos: LocalPhotos): Promise<{ treePhoto?: string; leafPhoto?: string }> {
    const key = Date.now().toString(36)
    return {
        treePhoto: photos.tree ? await keepPhoto(photos.tree, `${key}-tree`) : undefined,
        leafPhoto: photos.leaf ? await keepPhoto(photos.leaf, `${key}-leaf`) : undefined,
    }
}

/**
 * Keeps a tree added offline in the outbox, with its photos copied somewhere
 * Android won't clear. Once online its leaf photo is classified, and it's
 * only uploaded after the farmer confirms the variety (offline/sync.ts).
 */
export async function queueNewTree(
    farmId: string,
    farmName: string,
    tree: Pick<CoffeeTree, 'name' | 'coffeeType' | 'datePlanted' | 'coordinates' | 'address' | 'leafAttributes'> & Pick<NewCoffeeTree, 'aiArabicaPct' | 'varietyConfirmed'>,
    photos: LocalPhotos,
): Promise<void> {
    await enqueue({
        kind: 'tree.create',
        farmId,
        farmName,
        // Documented today, even though it uploads later (paper 2.3)
        body: { ...treeBody(tree), ...varietyGuessBody(tree), date_documented: toIsoDate(new Date()) },
        ...(await keepPhotos(photos)),
        varietyConfirmed: false,
    })
}

/**
 * Saves an edit made on the Edit Tree screen, retaken photos included. Online
 * it uploads the photos and returns the tree as saved; offline (or if the
 * server drops out partway) the whole edit waits in the outbox instead.
 */
export async function saveTreeEdit(
    coffee: CoffeeTree,
    retaken: LocalPhotos,
): Promise<{ outcome: 'saved'; tree: CoffeeTree } | { outcome: 'queued' }> {
    const queue = async () => {
        await enqueue({
            kind: 'tree.update',
            farmId: String(coffee.farmId),
            treeId: String(coffee.id),
            body: treeBody(coffee),
            ...(await keepPhotos(retaken)),
        })
        return { outcome: 'queued' as const }
    }

    if (getConnectivity() === 'offline') return queue()
    try {
        const photos: RetakenPhotos = {}
        if (retaken.tree) photos.treePhotoPath = await uploadTreePhoto(coffee.farmId, retaken.tree, 'tree')
        if (retaken.leaf) photos.leafPhotoPath = await uploadTreePhoto(coffee.farmId, retaken.leaf, 'leaf')
        return { outcome: 'saved', tree: await saveCoffeeTree(coffee, photos) }
    } catch (cause) {
        if (cause instanceof ServerUnreachableError) return queue()
        throw cause
    }
}

/**
 * Convert a JSON read object into `CoffeeTree`
 * @param raw The JSON body containing the CoffeeTree object properties
 * @returns
 */
function toCoffeeTree(raw: CoffeeTreeJSON): CoffeeTree {
    return {
        ...raw,
        name: raw.name ?? '',
        coordinates: [raw.coordinates[0], raw.coordinates[1]],
        coffeeType: raw.coffeeType as CoffeeTree['coffeeType'],
        leafAttributes: (raw.leafAttributes ?? []) as LeafAttribute[],
        datePlanted: raw.datePlanted ? new Date(raw.datePlanted) : null,
        dateDocumented: new Date(raw.dateDocumented),
    };
}
