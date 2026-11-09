import { HarvestRecord } from '../types/HarvestTypes';

/**
 * A record less than this many days after the previous one is in the same
 * season. Matches the server's SEASON_GAP_DAYS, so the two agree on what a
 * season is.
 */
export const SEASON_GAP_DAYS = 90

const DAY_MS = 24 * 60 * 60 * 1000

function days(iso: string): number {
    return Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY_MS)
}

export type RecordedSeason = { start: string; end: string; kg: number }

/**
 * The farm's most recent season as recorded, still running or not. The server
 * only counts finished seasons toward the estimate, so a farm whose first
 * harvests were just logged has none and would read 0 kg; the owner's own
 * records are the right thing to show on "Yield by farm".
 */
export function latestRecordedSeason(records: HarvestRecord[], farmId: string): RecordedSeason | null {
    const own = records
        .filter((record) => record.farmId === farmId && /^\d{4}-\d{2}-\d{2}/.test(record.harvestDate))
        .sort((a, b) => a.harvestDate.localeCompare(b.harvestDate))

    let season: RecordedSeason | null = null
    for (const record of own) {
        const date = record.harvestDate.slice(0, 10)
        const kg = Number(String(record.quantity).replace(/,/g, '')) || 0
        if (season !== null && days(date) - days(season.end) < SEASON_GAP_DAYS) {
            season = { start: season.start, end: date, kg: season.kg + kg }
        } else {
            season = { start: date, end: date, kg }
        }
    }
    return season
}
