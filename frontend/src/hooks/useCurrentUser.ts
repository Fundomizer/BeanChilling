import { DrawerUser } from '../types/DrawerTypes';
import { getCurrentUser } from '../services/user/getCurrentUser';
import { useResource } from './useResource';

export function useCurrentUser() {
    return useResource<DrawerUser>(getCurrentUser, 'Could not load your profile')
}
