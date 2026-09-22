import { useCallback } from 'react';
import { Farm } from '../types/FarmTypes';
import { deleteFarm, getFarm, saveFarm } from '../services/farms/getFarms';
import { describeApiError } from '../utils/apiErrorMessage';
import { useEditableRecord } from './useEditableRecord';

/**
 * The server checks each email in Roaster Access against real roaster
 * accounts and says which ones failed, among other field-level checks --
 * show the real reason, since "could not save" gives the owner no way to
 * know a typo is the problem.
 */
function describeSaveFailure(cause: unknown): string {
    return describeApiError(cause, {}, 'Could not save this farm')
}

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
        saveError: describeSaveFailure,
    })
}
