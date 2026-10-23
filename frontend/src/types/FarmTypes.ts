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

import { CoffeeTree } from "./GISTypes"

export type Farm = {
    id: string
    name: string
    /** Absent until the farms table carries a location. */
    coordinates?: [number, number]
    ownerName: string // TODO might change this to owner id instead in order to tie it to a user
    address: string
    imageUrl?: string
    /** Emails of the coffee roasters the owner has let view this farm. */
    permissions: string[]
    farmingPractices: string
    treeCount: string
    area: string
    arabicaCount: string
    robustaCount: string
    trees?: CoffeeTree
    /** "owner" may edit; "viewer" is a roaster the owner shared this farm with;
     *  "guest" is someone browsing without an account. */
    access: FarmAccess
}

export type FarmAccess = 'owner' | 'viewer' | 'guest'

// --- Wire format -----------------------------------------------------------

export type FarmDto = {
    farm_id: number
    name: string
    farm_owner_id: number
    altitude: number // TODO might not need this at all
    size: number // TODO might not need this at all
    processes: string
    tree_count: number
    /** Not on the entity yet. Join the owner and send their display name. */
    owner_name?: string
    /** Not on the entity yet. Needs a column on the farms table. */
    address?: string
    /** Not on the entity yet. Needs a column on the farms table. */
    image_url?: string
    /** Emails of the roasters with view access. Only sent to the farm's owner. */
    permissions?: string[]
    /** What the requester may do: "owner" edits, "viewer" only looks. */
    access?: FarmAccess
    /** Not on the entity yet. Needs a column on the farms table. */
    farming_practices?: string
    /**
     * Not on the entity yet. `tree_count` exists, but the split between
     * varieties does not - it needs either columns here or a count over the
     * trees table, which already carries a `variety`.
    */
    arabica_count?: number
    robusta_count?: number
    coordinates?: [number, number]
}

// Viewing shape/format. Used for the guests

export interface FarmView {
    id: string,
    name: string,
    coordinates?: [number, number],
    address: string,
    treeCount: string,
    arabicaCount: string,
    robustaCount: string,
    ownerName: string,
    email: string,
    contactNo: string,
}

export interface FarmViewDto {
    id: string,
    name: string,
    coordinates: [number, number],
    address: string,
    tree_count: string,
    arabica_count: string,
    robusta_count: string,
    owner_name: string,
    email: string,
    phone_number: string,
}

/** Sent when saving. The id is absent when the farm is new. */
export type FarmWriteDto = {
    farm_id?: number
    name: string
    owner_name: string
    address: string
    permissions: string[]
    farming_practices: string
    coordinates?: [number, number]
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
        access: 'owner',
    }
}


/**
 * The text fields a farm cannot be saved without, and how to name them when
 * they are missing. The location is checked separately, being a coordinate
 * pair rather than text.
 *
 * Permissions and the farming-practices note are the only optional fields: a
 * farm nobody shares is normal, and Lantapan Plot B ships with an empty
 * permissions list.
 */
const REQUIRED_TEXT_FIELDS: Record<RequiredTextField, string> = {
    name: 'Farm name',
    ownerName: 'Farm owner',
    address: 'Address',
}

type RequiredTextField = 'name' | 'ownerName' | 'address'

/** The message to show under each field that is missing, keyed by field. */
export type FarmErrors = Partial<Record<RequiredTextField | 'coordinates', string>>

/** Checks a farm before it is saved, for both the add and the edit screens. */
export function validateFarm(farm: Farm): FarmErrors {
    const errors: FarmErrors = {}

    for (const field of Object.keys(REQUIRED_TEXT_FIELDS) as RequiredTextField[]) {
        if (!farm[field].trim()) errors[field] = `${REQUIRED_TEXT_FIELDS[field]} is required`
    }

    if (!farm.coordinates) errors.coordinates = 'Location is required'

    return errors
}
