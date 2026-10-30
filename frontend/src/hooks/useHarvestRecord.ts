import { useCallback } from 'react';
import { HarvestRecord } from '../types/HarvestTypes';
import { getHarvest, saveHarvest } from '../services/harvest/getHarvests';
import { describeApiError } from '../utils/apiErrorMessage';
import { useEditableRecord } from './useEditableRecord';

function describeSaveFailure(cause: unknown): string {
    return describeApiError(cause, {}, 'Could not save this record')
}

/**
 * Backs the Add Record and Edit Record screens. A blank id starts a new record.
 */
export function useHarvestRecord(id: string) {
    const load = useCallback((signal?: AbortSignal) => getHarvest(id, signal), [id])
    const save = useCallback((value: HarvestRecord) => saveHarvest(value), [])

    return useEditableRecord<HarvestRecord>({
        load,
        save,
        loadError: 'Could not load this record',
        saveError: describeSaveFailure,
    })
}
