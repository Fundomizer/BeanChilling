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
    permissions: string[] // TODO removal or change to user ids instead of names
    farmingPractices: string
    treeCount: string
    area: string
    arabicaCount: string
    robustaCount: string
    trees?: CoffeeTree
}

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
    coordinates?: [number, number]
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
    }
}