import { Farm } from '../types/FarmTypes';
import { getFarms } from '../services/farms/getFarms';
import { useResource } from './useResource';

export function useFarms() {
    return useResource<Farm[]>(getFarms, 'Could not load your farms')
}
