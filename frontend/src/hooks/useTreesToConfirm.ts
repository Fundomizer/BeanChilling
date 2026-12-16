import { useCallback } from 'react';
import { getFarms } from '../services/farms/getFarms';
import { getCoffeeMarkers } from '../services/gis/getCoffeeMarkers';
import { CoffeeTree } from '../types/GISTypes';
import { Farm } from '../types/FarmTypes';
import { useResource } from './useResource';

export type TreesToConfirm = { farms: Farm[]; trees: CoffeeTree[] }

/**
 * Every tree on the owner's farms whose variety is still only the AI's guess
 * ("Not sure" on Add tree). Feeds the Farms tab's "N trees to confirm" row and
 * the Trees to confirm screen. Farms the owner only views are left out: only
 * the owner confirms.
 */
export function useTreesToConfirm() {
    const load = useCallback(async (signal?: AbortSignal): Promise<TreesToConfirm> => {
        const farms = (await getFarms(signal)).filter((farm) => farm.access === 'owner')
        const perFarm = await Promise.all(farms.map((farm) => getCoffeeMarkers(farm.id, signal)))
        return { farms, trees: perFarm.flat().filter((tree) => tree.varietyConfirmed === false) }
    }, [])
    return useResource(load, "Couldn't load the trees to confirm")
}
