import { ActivityLog } from '../types/ActivityLogTypes';
import { getActivityLogs } from '../services/activity/getActivityLogs';
import { useResource } from './useResource';

export function useActivityLogs() {
    return useResource<ActivityLog[]>(getActivityLogs, "Couldn't load your activity")
}
