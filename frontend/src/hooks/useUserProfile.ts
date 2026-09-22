import { useCallback } from 'react';
import { UserProfile } from '../types/ProfileTypes';
import { getUserProfile, updateUserProfile } from '../services/user/getUserProfile';
import { describeApiError } from '../utils/apiErrorMessage';
import { useEditableRecord } from './useEditableRecord';

const ERROR_MESSAGES: Record<string, string> = {
    email_already_registered: 'An account with that email already exists.',
}

function describeSaveFailure(cause: unknown): string {
    return describeApiError(cause, ERROR_MESSAGES, 'Could not save your details')
}

export function useUserProfile() {
    const load = useCallback((signal?: AbortSignal) => getUserProfile(signal), [])
    const save = useCallback((value: UserProfile) => updateUserProfile(value), [])

    return useEditableRecord<UserProfile>({
        load,
        save,
        loadError: 'Could not load your details',
        saveError: describeSaveFailure,
    })
}
