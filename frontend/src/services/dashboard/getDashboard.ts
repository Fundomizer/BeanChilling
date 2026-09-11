import { getJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import dashboardFixture from './__fixtures__/dashboard.json';
import {
    Dashboard,
    DashboardDto,
    DashboardStat,
    DashboardStatDto,
    QuickAction,
    QuickActionDto,
} from '../../types/DashboardTypes';
/**
 * Fetches the signed-in user's dashboard.
 *
 * The server decides which tiles exist and what they say, so the same endpoint
 * serves the farmer and the roaster dashboards. The UI renders whatever comes
 * back.
 */
export async function getDashboard(signal?: AbortSignal): Promise<Dashboard> {
    // While the endpoint is being built, serve the sample response instead.
    // See __fixtures__/README.md — the fixture is the contract.
    const dto = USE_MOCK_DATA
        ? (dashboardFixture as DashboardDto)
        : await getJson<DashboardDto>('/api/dashboard', signal)

    return {
        role: dto.role,
        userName: dto.user_name ?? '',
        contextLine: dto.context_line ?? '',
        stats: (dto.stats ?? []).map(toDashboardStat),
        quickActions: (dto.quick_actions ?? []).map(toQuickAction),
    }
}

function toQuickAction(dto: QuickActionDto): QuickAction {
    return {
        id: dto.id,
        label: dto.label,
        iconKey: dto.icon_key,
    }
}

/** Translates one wire-format tile into the camelCase shape components use. */
function toDashboardStat(dto: DashboardStatDto): DashboardStat {
    return {
        id: dto.id,
        label: dto.label,
        iconKey: dto.icon_key,
        body: dto.body,
    }
}
