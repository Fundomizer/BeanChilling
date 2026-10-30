import { getJson } from '../apiClient'

/**
 * GET /api/farms/<id>/harvest-summary -- readable without an account. The
 * estimate is worked out on the server from the farm's logged harvests
 * (backend/app/services/harvest_estimate_service.py).
 */
export type HarvestEstimateDto =
    | {
        status: 'estimated'
        unit: 'kg'
        low_kg: number
        high_kg: number
        expected_start: string
        expected_end: string
        last_season_kg: number
    }
    | { status: 'not_enough_data'; closed_seasons: number; seasons_needed: number }

/** One season the estimate used, with the records behind its total. */
export interface HarvestSeasonDto {
    start: string
    end: string
    total_kg: number
    records: { date: string; kg: number }[]
}

export interface HarvestSummaryDto {
    farm_id: number
    latest_harvest: { harvest_date: string; quantity_kg: number } | null
    estimate: HarvestEstimateDto
    /** The finished seasons the estimate used, oldest first. */
    seasons?: HarvestSeasonDto[]
}

export async function getHarvestSummary(farmId: string, signal?: AbortSignal): Promise<HarvestSummaryDto> {
    return getJson<HarvestSummaryDto>(`/api/farms/${farmId}/harvest-summary`, signal)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2027-04-20", "2027-05-18" -> "Apr – May 2027" (month precision only). */
export function formatExpectedPeriod(start: string, end: string): string {
    const [startYear, startMonth] = start.split('-').map(Number)
    const [endYear, endMonth] = end.split('-').map(Number)
    const from = MONTHS[startMonth - 1]
    const to = MONTHS[endMonth - 1]
    if (startYear !== endYear) return `${from} ${startYear} – ${to} ${endYear}`
    return from === to ? `${from} ${startYear}` : `${from} – ${to} ${startYear}`
}
