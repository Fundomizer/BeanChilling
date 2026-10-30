import { useCallback } from 'react';
import { getFarms } from '../services/farms/getFarms';
import { HarvestSummaryDto, getHarvestSummary } from '../services/harvest/getHarvestSummary';
import { Farm } from '../types/FarmTypes';
import { useResource } from './useResource';

export type FarmWithSummary = { farm: Farm; summary: HarvestSummaryDto | null }

/**
 * The signed-in owner's farms, each with its harvest summary (latest harvest,
 * estimate and the seasons behind it). Home and the Harvest tab read their
 * figures from these, so they agree with Farm details.
 */
export function useOwnerFarms() {
    const load = useCallback(async (signal?: AbortSignal): Promise<FarmWithSummary[]> => {
        const farms = await getFarms(signal)
        return Promise.all(farms.map(async (farm) => ({
            farm,
            // One farm's summary failing shouldn't blank the others
            summary: await getHarvestSummary(farm.id, signal).catch(() => null),
        })))
    }, [])
    return useResource(load, 'Could not load your farms')
}

/** The total of a farm's most recent finished season, or 0 with none. */
export function lastSeasonKg(summary: HarvestSummaryDto | null): number {
    const seasons = summary?.seasons ?? []
    return seasons.length ? seasons[seasons.length - 1].total_kg : 0
}
