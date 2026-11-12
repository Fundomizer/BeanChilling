import type { OutboxStatus } from '../services/offline/outbox'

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
    /** "HH:MM" on the phone's clock when it was picked; '' for older records. */
    harvestTime?: string
    /** Kept as text so a partially typed amount survives editing. */
    quantity: string
    /** kg of each variety (Nov 12 on); '' when not given. quantity is their sum. */
    arabicaKg?: string
    robustaKg?: string
    /** Matches one of the unit options, e.g. "kg". */
    unit: string
    qualityGrade: string
    harvestMethod: string
    notes: string
    /** Set while it's saved on the phone but not on the server yet. */
    syncState?: OutboxStatus
}

/** The blank record the Add Record screen starts from. */
export function emptyHarvestRecord(): HarvestRecord {
    return {
        id: '',
        farmId: '',
        farmName: '',
        harvestDate: '',
        harvestTime: '',
        quantity: '',
        arabicaKg: '',
        robustaKg: '',
        // The form asks for kg of fresh cherry
        unit: 'kg',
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

/** One farm's total on the yield comparison. */
export type FarmYield = {
    farmId: string
    farmName: string
    /** Rendered verbatim, e.g. "2,156 kg". */
    total: string
    /** Raw figure, used only to size the bar against the largest farm. */
    amount: number
}

/** One period on the harvest summary. */
export type HarvestSummary = {
    id: string
    /** e.g. "Dec 1-15, 2024". The backend owns the wording. */
    period: string
    grade: string
    method: string
    /** Rendered verbatim, e.g. "420 kg". */
    total: string
}

/**
 * How this user's farms compare (thesis Figure 18): against the average of
 * every other farm on the server, and against farms nearby theirs. Either
 * figure is null when there's nothing to compare against yet (no other farm
 * at all, no farm of the user's own with a pinned location, or nothing else
 * within range) -- a proof of concept, not a tuned benchmark; see the
 * backend's harvest_service.py for the assumptions behind it.
 */
export type FarmOverviewBenchmark = {
    averageFarmKg: number | null
    nearbyFarmsKg: number | null
    nearbyFarmsCount: number
}

/**
 * The Harvest tab: totals per farm and recent periods, rather than the full
 * record list, which sits behind "View All Harvest Records".
 */
export type FarmOverview = {
    yields: FarmYield[]
    summary: HarvestSummary[]
    benchmark: FarmOverviewBenchmark
}

// --- Wire format -----------------------------------------------------------

export type HarvestRecordDto = {
    /** A string ("local-...") for a record made offline and not uploaded yet. */
    harvest_id: number | string
    farm_id: number
    /** Join on the farm so the list can show a name without a second call. */
    farm_name?: string
    /** "2026-05-18" */
    harvest_date: string
    /** "09:15", or null for records logged before times were kept */
    harvest_time?: string | null
    quantity: number
    arabica_kg?: number | null
    robusta_kg?: number | null
    unit: string
    /** Optional on the server; null when the owner never set them. */
    quality_grade?: string | null
    harvest_method?: string | null
    notes?: string
    /** Added on the phone for a record still in the outbox; never from the server. */
    sync_state?: OutboxStatus
}

/** Sent when saving. The id is absent when the record is new. */
export type HarvestRecordWriteDto = {
    harvest_id?: number
    farm_id: number
    harvest_date: string
    /** Left out when unknown (a past season entered by month) */
    harvest_time?: string
    quantity: number
    arabica_kg?: number
    robusta_kg?: number
    unit: string
    /** Left out when blank: the server takes them as optional. */
    quality_grade?: string
    harvest_method?: string
    notes: string
}

export type FarmYieldDto = {
    farm_id: number
    farm_name: string
    total_kg: number
}

export type HarvestSummaryDto = {
    summary_id: number
    period_label: string
    quality_grade: string
    harvest_method: string
    quantity: number
    unit: string
}

export type FarmOverviewBenchmarkDto = {
    average_farm_kg: number | null
    nearby_farms_kg: number | null
    nearby_farms_count: number
}

export type FarmOverviewDto = {
    yields?: FarmYieldDto[]
    summary?: HarvestSummaryDto[]
    benchmark?: FarmOverviewBenchmarkDto | null
}

export type HarvestOptionsDto = {
    units: string[]
    quality_grades: string[]
    harvest_methods: string[]
}
