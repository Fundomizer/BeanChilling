import { Farm } from '../types/FarmTypes';
import { getFarms } from '../services/farms/getFarms';
import { useResource } from './useResource';

export function useFarms() {
    return useResource<Farm[]>(getFarms, "Couldn't load your farms")
}
