import { useCallback } from 'react';
import { getFarms } from '../services/farms/getFarms';
import { getHarvests } from '../services/harvest/getHarvests';
import { HarvestSummaryDto } from '../services/harvest/getHarvestSummary';
import { Farm } from '../types/FarmTypes';
import { HarvestRecord } from '../types/HarvestTypes';
import { harvestSummaryFromRecords } from '../utils/harvestSeasons';
import { toIsoDate } from '../utils/isoDate';
import { useResource } from './useResource';

export type FarmWithSummary = { farm: Farm; summary: HarvestSummaryDto | null }
export type OwnerFarms = { farms: FarmWithSummary[]; records: HarvestRecord[] }

/**
 * The signed-in owner's farms, each with its harvest summary (latest harvest,
 * estimate and the seasons behind it), worked out on the phone from the one
 * harvest list every tab reads (utils/harvestSeasons.ts). Home, the Harvest
 * tab and Farm details used to mix the server's summary with the record
 * list, so a harvest just logged (or waiting to upload) showed on one tab
 * and not another (user feedback, Nov 11).
 */
export function useOwnerFarms() {
    const load = useCallback(async (signal?: AbortSignal): Promise<OwnerFarms> => {
        const [farms, records] = await Promise.all([getFarms(signal), getHarvests(signal)])
        const today = toIsoDate(new Date())
        return {
            farms: farms.map((farm) => ({
                farm,
                summary: harvestSummaryFromRecords(records, farm.id, today, {
                    arabica: Number(String(farm.arabicaCount).replace(/,/g, '')) || 0,
                    robusta: Number(String(farm.robustaCount).replace(/,/g, '')) || 0,
                }),
            })),
            records,
        }
    }, [])
    return useResource(load, "Couldn't load your farms")
}

/** The total of a farm's most recent season the estimate used, or 0 with none. */
export function lastSeasonKg(summary: HarvestSummaryDto | null): number {
    const seasons = summary?.seasons ?? []
    return seasons.length ? seasons[seasons.length - 1].total_kg : 0
}
