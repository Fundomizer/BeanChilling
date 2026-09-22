import { useCallback, useEffect, useState } from 'react';
import { HarvestOptions, HarvestRecord } from '../types/HarvestTypes';
import { getHarvest, getHarvestOptions, saveHarvest } from '../services/harvest/getHarvests';
import { describeApiError } from '../utils/apiErrorMessage';
import { useEditableRecord } from './useEditableRecord';

function describeSaveFailure(cause: unknown): string {
    return describeApiError(cause, {}, 'Could not save this record')
}

/**
 * Backs the Add Record and Edit Record screens. A blank id starts a new record.
 *
 * The dropdown vocabularies come from the backend too, so the form never
 * hard-codes a grade or a method.
 */
export function useHarvestRecord(id: string) {
    const load = useCallback((signal?: AbortSignal) => getHarvest(id, signal), [id])
    const save = useCallback((value: HarvestRecord) => saveHarvest(value), [])

    const record = useEditableRecord<HarvestRecord>({
        load,
        save,
        loadError: 'Could not load this record',
        saveError: describeSaveFailure,
    })

    const [options, setOptions] = useState<HarvestOptions | null>(null)

    useEffect(() => {
        const controller = new AbortController()
        getHarvestOptions(controller.signal)
            .then(setOptions)
            // The fields still work without them; they just have no choices yet
            .catch(() => setOptions(null))
        return () => controller.abort()
    }, [])

    return { ...record, options }
}
