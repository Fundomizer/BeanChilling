import { FarmOverview } from '../types/HarvestTypes';
import { getFarmOverview } from '../services/harvest/getHarvests';
import { useResource } from './useResource';

export function useFarmOverview() {
    return useResource<FarmOverview>(getFarmOverview, 'Could not load your harvest overview')
}
