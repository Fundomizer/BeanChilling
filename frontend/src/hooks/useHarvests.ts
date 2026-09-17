import { HarvestRecord } from '../types/HarvestTypes';
import { getHarvests } from '../services/harvest/getHarvests';
import { useResource } from './useResource';

export function useHarvests() {
    return useResource<HarvestRecord[]>(getHarvests, 'Could not load your records')
}
