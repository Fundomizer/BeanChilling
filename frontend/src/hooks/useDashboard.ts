import { Dashboard } from '../types/DashboardTypes';
import { getDashboard } from '../services/dashboard/getDashboard';
import { useResource } from './useResource';

/**
 * Loads the dashboard: the greeting, the stat tiles and the quick actions.
 *
 * Returned under a `dashboard` key because the screen reads it as one object,
 * a shape left over from when weather loaded alongside it.
 */
export function useDashboard() {
    const dashboard = useResource<Dashboard>(getDashboard, 'Could not load your dashboard')

    return { dashboard, reloadDashboard: dashboard.reload }
}
