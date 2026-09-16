/**
 * Farm contracts.
 *
 * The DTO follows the `Farm` entity the admin client already defines
 * (farm_id, name, farm_owner_id, altitude, size, processes, tree_count).
 *
 * The My Farm and Add Farm designs also need a photo, the owner's name, a
 * location, a permissions list and a farming-practices note. None of those are
 * on the entity yet, so they are marked below for the backend. Note that
 * `processes` is the processing method ("Washed, Honey") and is not the same
 * thing as the farming practices the form collects.
 */

export type Farm = {
    id: string
    name: string
    /** Display name of the owner. Empty when the backend has not sent one. */
    ownerName: string
    /** Where the farm is. Shown under the owner on the list card. */
    address: string
    /** Remote photo. Undefined falls back to a glyph. */
    imageUrl?: string
    /** Names of the people granted access to this farm. */
    permissions: string[]
    /** Free text: irrigation, fertilisation, pest control and so on. */
    farmingPractices: string
    /** Shown on the My Farms card. Formatting is the backend's job. */
    treeCount: string
    /** Hectares, e.g. "4.2 ha". */
    area: string
    arabicaCount: string
    robustaCount: string
}

/** The blank farm the Add Farm screen starts from. */
export function emptyFarm(): Farm {
    return {
        id: '',
        name: '',
        ownerName: '',
        address: '',
        permissions: [],
        farmingPractices: '',
        treeCount: '',
        area: '',
        arabicaCount: '',
        robustaCount: '',
    }
}

// --- Wire format -----------------------------------------------------------

export type FarmDto = {
    farm_id: number
    name: string
    farm_owner_id: number
    altitude: number
    size: number
    processes: string
    tree_count: number
    /** Not on the entity yet. Join the owner and send their display name. */
    owner_name?: string
    /** Not on the entity yet. Needs a column on the farms table. */
    address?: string
    /** Not on the entity yet. Needs a column on the farms table. */
    image_url?: string
    /** Not on the entity yet. Needs a farm-permissions join table. */
    permissions?: string[]
    /** Not on the entity yet. Needs a column on the farms table. */
    farming_practices?: string
    /**
     * Not on the entity yet. `tree_count` exists, but the split between
     * varieties does not - it needs either columns here or a count over the
     * trees table, which already carries a `variety`.
     */
    arabica_count?: number
    robusta_count?: number
}

/** Sent when saving. The id is absent when the farm is new. */
export type FarmWriteDto = {
    farm_id?: number
    name: string
    owner_name: string
    address: string
    permissions: string[]
    farming_practices: string
}
