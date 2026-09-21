import { useCallback } from 'react';
import { Farm } from '../types/FarmTypes';
import { deleteFarm, getFarm, saveFarm } from '../services/farms/getFarms';
import { ApiError } from '../services/apiClient';
import { useEditableRecord } from './useEditableRecord';

/**
 * The server checks each email in Permissions against real roaster accounts and
 * says which ones failed. Show that, since "could not save" gives the owner no
 * way to know a typo is the problem.
 */
function describeSaveFailure(cause: unknown): string {
    if (cause instanceof ApiError && cause.status === 400) {
        const details = (cause.body as { details?: { permissions?: string[] } } | undefined)?.details
        if (details?.permissions?.length) return details.permissions.join(' ')
    }
    return 'Could not save this farm'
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
