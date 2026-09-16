import { ActivityLog } from '../types/ActivityLogTypes';
import { getActivityLogs } from '../services/activity/getActivityLogs';
import { useResource } from './useResource';

export function useActivityLogs() {
    return useResource<ActivityLog[]>(getActivityLogs, 'Could not load your activity')
}
