/**
 * Harvesting record contracts.
 *
 * There is no harvest entity in the model yet - the backend needs a new table
 * keyed by farm_id holding the date, quantity, grade, method and notes below.
 */

export type HarvestRecord = {
    id: string
    /** The farm this harvest came from. */
    farmId: string
    farmName: string
    /** ISO date, e.g. "2026-05-18". Formatted for display at the edge. */
    harvestDate: string
    /** Kept as text so a partially typed amount survives editing. */
    quantity: string
    /** Matches one of the unit options, e.g. "kg". */
    unit: string
    qualityGrade: string
    harvestMethod: string
    notes: string
}

/** The blank record the Add Record screen starts from. */
export function emptyHarvestRecord(): HarvestRecord {
    return {
        id: '',
        farmId: '',
        farmName: '',
        harvestDate: '',
        quantity: '',
        unit: '',
        qualityGrade: '',
        harvestMethod: '',
        notes: '',
    }
}

/**
 * The dropdown choices on the record form.
 *
 * Served rather than hard-coded so the backend owns the vocabulary and the app
 * does not need a release to add a grade or a method.
 */
export type HarvestOptions = {
    units: string[]
    qualityGrades: string[]
    harvestMethods: string[]
}

// --- Wire format -----------------------------------------------------------

export type HarvestRecordDto = {
    harvest_id: number
    farm_id: number
    /** Join on the farm so the list can show a name without a second call. */
    farm_name?: string
    /** "2026-05-18" */
    harvest_date: string
    quantity: number
    unit: string
    quality_grade: string
    harvest_method: string
    notes?: string
}

/** Sent when saving. The id is absent when the record is new. */
export type HarvestRecordWriteDto = {
    harvest_id?: number
    farm_id: number
    harvest_date: string
    quantity: number
    unit: string
    quality_grade: string
    harvest_method: string
    notes: string
}

export type HarvestOptionsDto = {
    units: string[]
    quality_grades: string[]
    harvest_methods: string[]
}
