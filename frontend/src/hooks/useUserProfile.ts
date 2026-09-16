import { useCallback } from 'react';
import { UserProfile } from '../types/ProfileTypes';
import { getUserProfile, updateUserProfile } from '../services/user/getUserProfile';
import { useEditableRecord } from './useEditableRecord';

export function useUserProfile() {
    const load = useCallback((signal?: AbortSignal) => getUserProfile(signal), [])
    const save = useCallback((value: UserProfile) => updateUserProfile(value), [])

    return useEditableRecord<UserProfile>({
        load,
        save,
        loadError: 'Could not load your details',
        saveError: 'Could not save your details',
    })
}
