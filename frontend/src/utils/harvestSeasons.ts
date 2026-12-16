import { HarvestRecord } from '../types/HarvestTypes';
import { HarvestEstimateDto, HarvestSeasonDto, HarvestSummaryDto } from '../services/harvest/getHarvestSummary';
import { parseKg } from './parseKg';

/**
 * The owner's harvest figures, worked out on the phone from the same record
 * list every tab reads. The server's harvest_estimate_service.py does the
 * same sums for roasters; this copy follows it rule for rule, so Home, the
 * Harvest tab and Farm details always agree with each other, offline and
 * right after a harvest is logged, edited, deleted or undone (user feedback
 * Nov 11: "harvest information is inconsistent with the other tabs").
 */

/**
 * A record less than this many days after the previous one is in the same
 * season. Matches the server's SEASON_GAP_DAYS.
 */
export const SEASON_GAP_DAYS = 90
export const MIN_SEASONS = 2
export const MAX_SEASONS = 3
const ROUND_TO_KG = 10
const CHERRY_TO_GREEN_RATIO = 5.5
const KG_PER_UNIT: Record<string, number> = { kg: 1, lbs: 0.45359237, sacks: 60 }

const DAY_MS = 24 * 60 * 60 * 1000

function days(iso: string): number {
    return Math.floor(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY_MS)
}

/** A record's weight in kg, whatever unit an older record was logged in. */
export function recordKg(record: HarvestRecord): number {
    return (parseKg(record.quantity) ?? 0) * (KG_PER_UNIT[record.unit || 'kg'] ?? 1)
}

export type RecordedSeason = { start: string; end: string; kg: number; records: HarvestRecord[] }

/** A farm's records grouped into seasons, oldest first. */
export function farmSeasons(records: HarvestRecord[], farmId: string): RecordedSeason[] {
    const own = records
        .filter((record) => record.farmId === farmId && /^\d{4}-\d{2}-\d{2}/.test(record.harvestDate) && parseKg(record.quantity) !== null)
        .sort((a, b) => a.harvestDate.localeCompare(b.harvestDate) || (a.harvestTime ?? '').localeCompare(b.harvestTime ?? ''))

    const seasons: RecordedSeason[] = []
    for (const record of own) {
        const date = record.harvestDate.slice(0, 10)
        const last = seasons[seasons.length - 1]
        if (last && days(date) - days(last.end) < SEASON_GAP_DAYS) {
            last.end = date
            last.kg += recordKg(record)
            last.records.push(record)
        } else {
            seasons.push({ start: date, end: date, kg: recordKg(record), records: [record] })
        }
    }
    return seasons
}

/** The farm's most recent season as recorded, still running or not. */
export function latestRecordedSeason(records: HarvestRecord[], farmId: string): RecordedSeason | null {
    const seasons = farmSeasons(records, farmId)
    return seasons[seasons.length - 1] ?? null
}

/** True while the season is still running: its last pick is under 90 days old. */
export function isRunning(season: RecordedSeason, today: string): boolean {
    return days(today) - days(season.end) < SEASON_GAP_DAYS
}

function oneYearLater(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number)
    // Feb 29 becomes Feb 28, as on the server
    const day = m === 2 && d === 29 ? 28 : d
    return `${y + 1}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

const roundDown = (kg: number) => Math.floor(kg / ROUND_TO_KG) * ROUND_TO_KG
const roundUp = (kg: number) => Math.ceil(kg / ROUND_TO_KG) * ROUND_TO_KG
const round2 = (kg: number) => Math.round(kg * 100) / 100

/** The seasons the estimate uses: the finished ones once there are 2, else all. */
function seasonsForEstimate(seasons: RecordedSeason[], today: string): RecordedSeason[] {
    const closed = seasons.filter((season) => !isRunning(season, today))
    return (closed.length >= MIN_SEASONS ? closed : seasons).slice(-MAX_SEASONS)
}

function toSeasonDto(season: RecordedSeason): HarvestSeasonDto {
    return {
        start: season.start,
        end: season.end,
        total_kg: round2(season.kg),
        records: season.records.map((record) => ({ date: record.harvestDate.slice(0, 10), kg: round2(recordKg(record)) })),
    }
}

function estimateOf(records: HarvestRecord[], farmId: string, today: string) {
    const seasons = farmSeasons(records, farmId)
    const used = seasonsForEstimate(seasons, today)
    const latestRecord = seasons.length ? [...seasons[seasons.length - 1].records].pop()! : null

    let estimate: HarvestEstimateDto
    if (used.length < MIN_SEASONS) {
        estimate = { status: 'not_enough_data', seasons_added: seasons.length, closed_seasons: seasons.length, seasons_needed: MIN_SEASONS }
    } else {
        const totals = used.map((season) => season.kg)
        const last = used[used.length - 1]
        let start = oneYearLater(last.start)
        let end = oneYearLater(last.end)
        while (end < today) {
            start = oneYearLater(start)
            end = oneYearLater(end)
        }
        estimate = {
            status: 'estimated',
            unit: 'kg',
            low_kg: roundDown(Math.min(...totals)),
            high_kg: roundUp(Math.max(...totals)),
            expected_start: start,
            expected_end: end,
            last_season_kg: round2(last.kg),
            green_low_kg: roundDown(Math.min(...totals) / CHERRY_TO_GREEN_RATIO),
            green_high_kg: roundUp(Math.max(...totals) / CHERRY_TO_GREEN_RATIO),
            cherry_to_green_ratio: CHERRY_TO_GREEN_RATIO,
        }
    }
    return { estimate, used, latestRecord }
}

export type Variety = 'arabica' | 'robusta'

/**
 * A record's kg of one variety: as logged (Nov 12 on), or for older records
 * the total split by the farm's share of that variety's trees. Same rule as
 * the server's harvest_estimate_service.variety_kg.
 */
export function varietyKg(record: HarvestRecord, variety: Variety, arabicaShare: number): number {
    const logged = (record.arabicaKg ?? '') !== '' || (record.robustaKg ?? '') !== ''
    if (logged) return parseKg(variety === 'arabica' ? record.arabicaKg : record.robustaKg) ?? 0
    return recordKg(record) * (variety === 'arabica' ? arabicaShare : 1 - arabicaShare)
}

/**
 * One farm's harvest summary from the owner's records, in the server's shape
 * (GET /api/farms/<id>/harvest-summary), so the same cards can show it. With
 * the farm's tree counts it also sums up each variety (by_variety).
 */
export function harvestSummaryFromRecords(
    records: HarvestRecord[],
    farmId: string,
    today: string,
    trees?: { arabica: number; robusta: number },
): HarvestSummaryDto {
    const { estimate, used, latestRecord } = estimateOf(records, farmId, today)
    const summary: HarvestSummaryDto = {
        farm_id: Number(farmId),
        latest_harvest: latestRecord ? { harvest_date: latestRecord.harvestDate.slice(0, 10), quantity_kg: round2(recordKg(latestRecord)) } : null,
        estimate,
        seasons: used.map(toSeasonDto),
    }
    if (trees) {
        const total = trees.arabica + trees.robusta
        const arabicaShare = total ? trees.arabica / total : 0.5
        const own = records.filter((record) => record.farmId === farmId)
        summary.by_variety = {}
        for (const variety of ['arabica', 'robusta'] as Variety[]) {
            const narrowed = own
                .map((record) => ({ ...record, quantity: String(round2(varietyKg(record, variety, arabicaShare))), unit: 'kg' }))
                .filter((record) => Number(record.quantity) > 0)
            if (narrowed.length === 0 && trees[variety] === 0) continue
            const result = estimateOf(narrowed, farmId, today)
            summary.by_variety[variety] = {
                trees: trees[variety],
                latest_harvest: result.latestRecord
                    ? { harvest_date: result.latestRecord.harvestDate.slice(0, 10), quantity_kg: round2(recordKg(result.latestRecord)) }
                    : null,
                estimate: result.estimate,
            }
        }
    }
    return summary
}

/** Kg of one variety picked in the season still running, or null when none is running. */
export function pickedSoFarOf(records: HarvestRecord[], farmId: string, today: string, variety: Variety, arabicaShare: number): number | null {
    const latest = latestRecordedSeason(records, farmId)
    if (!latest || !isRunning(latest, today)) return null
    return latest.records.reduce((sum, record) => sum + varietyKg(record, variety, arabicaShare), 0)
}

/**
 * Kg picked in the season still running, or null when none is running: the
 * "180 kg picked so far" on a Home farm card.
 */
export function pickedSoFar(records: HarvestRecord[], farmId: string, today: string): number | null {
    const latest = latestRecordedSeason(records, farmId)
    return latest && isRunning(latest, today) ? latest.kg : null
}
