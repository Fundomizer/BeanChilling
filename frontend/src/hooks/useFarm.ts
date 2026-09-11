import { useCallback } from 'react';
import { Farm } from '../types/FarmTypes';
import { deleteFarm, getFarm, saveFarm } from '../services/farms/getFarms';
import { useEditableRecord } from './useEditableRecord';

/**
 * Backs the Add Farm and Edit Farm screens. A blank id starts a new farm.
 */
export function useFarm(id: string) {
    const load = useCallback((signal?: AbortSignal) => getFarm(id, signal), [id])
    const save = useCallback((value: Farm) => saveFarm(value), [])
    const remove = useCallback((value: Farm) => deleteFarm(value), [])

    return useEditableRecord<Farm>({
        load,
        save,
        remove,
        loadError: 'Could not load this farm',
        saveError: 'Could not save this farm',
    })
}
