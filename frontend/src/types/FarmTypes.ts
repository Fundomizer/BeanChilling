/**
 * Farm contracts.
 *
 * The DTO follows the `Farm` entity the admin client already defines
 * (farm_id, name, farm_owner_id, altitude, size, processes, tree_count).
 *
 * The My Farm and Add Farm designs also need a photo, the owner's name, a
 * location and a farming-practices note. None of those are
 * on the entity yet, so they are marked below for the backend. Note that
 * `processes` is the processing method ("Washed, Honey") and is not the same
 * thing as the farming practices the form collects.
 */

import { CoffeeTree } from "./GISTypes"
import { ProcessingMethod } from "../constants/processingMethods"

/** What a roaster buys on, set by the owner on the farm form. */
export type BuyingInfo = {
    /** Metres above sea level, as typed; blank when unknown. */
    altitude: string
    /** Specific varieties grown, e.g. Typica, Catimor (free text). */
    varieties: string[]
    processingMethods: ProcessingMethod[]
    /** Whether the owner has coffee to sell. */
    forSale: boolean
}

export type Farm = {
    id: string
    name: string
    /** Absent until the farms table carries a location. */
    coordinates?: [number, number]
    /** Short code such as SCP-01 that prefixes the farm's tree IDs. Set by the server. */
    code?: string
    ownerName: string // TODO might change this to owner id instead in order to tie it to a user
    address: string
    imageUrl?: string
    farmingPractices: string
    treeCount: string
    area: string
    arabicaCount: string
    robustaCount: string
    trees?: CoffeeTree
    /** "owner" may edit; "guest" is someone browsing without an account.
     *  (Farms are no longer shared with roaster accounts.) */
    access: FarmAccess
} & BuyingInfo

export type FarmAccess = 'owner' | 'guest'

// --- Wire format -----------------------------------------------------------

export type FarmDto = {
    farm_id: number
    name: string
    farm_owner_id: number
    altitude: number | null
    size: number // TODO might not need this at all
    processes: string
    tree_count: number
    /** Not on the entity yet. Join the owner and send their display name. */
    owner_name?: string
    code?: string
    /** Not on the entity yet. Needs a column on the farms table. */
    address?: string
    /** Not on the entity yet. Needs a column on the farms table. */
    image_url?: string
    /** Emails of the roasters with view access. Only sent to the farm's owner. */
    /** What the requester may do: "owner" edits; "guest" only looks. */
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
    varieties?: string[]
    processing_methods?: ProcessingMethod[]
    for_sale?: boolean
}

// Viewing shape/format. Used for the guests

export type FarmView = {
    id: string,
    name: string,
    /** Short code such as SCP-01; blank on a farm made before codes existed. */
    code: string,
    coordinates?: [number, number],
    address: string,
    treeCount: string,
    arabicaCount: string,
    robustaCount: string,
    ownerName: string,
    email: string,
    contactNo: string,
    /** False when the owner chose not to share their email and phone with roasters. */
    showContact: boolean,
} & BuyingInfo

export interface FarmViewDto {
    id: string,
    name: string,
    code?: string | null,
    coordinates: [number, number],
    address: string,
    tree_count: string,
    arabica_count: string,
    robusta_count: string,
    owner_name: string,
    /** null when the owner hides their contact details (show_contact false). */
    email: string | null,
    phone_number: string | null,
    show_contact?: boolean,
    altitude?: number | null,
    varieties?: string[],
    processing_methods?: ProcessingMethod[],
    for_sale?: boolean,
}

/** Sent when saving. The id is absent when the farm is new. */
export type FarmWriteDto = {
    farm_id?: number
    name: string
    owner_name: string
    address: string
    farming_practices: string
    coordinates?: [number, number]
    altitude: number | null
    varieties: string[]
    processing_methods: ProcessingMethod[]
    for_sale: boolean
}

/** The blank farm the Add Farm screen starts from. */
export function emptyFarm(): Farm {
    return {
        id: '',
        name: '',
        ownerName: '',
        address: '',
        farmingPractices: '',
        treeCount: '',
        area: '',
        arabicaCount: '',
        robustaCount: '',
        access: 'owner',
        ...emptyBuyingInfo(),
    }
}

export function emptyBuyingInfo(): BuyingInfo {
    return { altitude: '', varieties: [], processingMethods: [], forSale: false }
}


/**
 * The text fields a farm cannot be saved without, and what to tell the owner
 * when one is missing (the wording of Figma "Add Farm · missing fields"). The location is checked separately, being a coordinate
 * pair rather than text.
 *
 * The farming-practices note is the only optional field.
 */
const REQUIRED_TEXT_FIELDS: Record<RequiredTextField, string> = {
    name: 'Enter the farm name.',
    address: 'Add the location first, or type the address.',
}

type RequiredTextField = 'name' | 'address'

/** The message to show under each field that is missing, keyed by field. */
export type FarmErrors = Partial<Record<RequiredTextField | 'coordinates', string>>

/** Checks a farm before it is saved, for both the add and the edit screens. */
export function validateFarm(farm: Farm): FarmErrors {
    const errors: FarmErrors = {}

    for (const field of Object.keys(REQUIRED_TEXT_FIELDS) as RequiredTextField[]) {
        if (!farm[field].trim()) errors[field] = REQUIRED_TEXT_FIELDS[field]
    }

    if (!farm.coordinates) errors.coordinates = 'Add the location. Tap Use current location, or the pin to pick it on the map.'

    return errors
}
