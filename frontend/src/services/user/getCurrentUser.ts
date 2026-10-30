import { getJson } from '../apiClient';
import { UserType } from '../../types/DashboardTypes';
import { CurrentUserDto, DrawerUser } from '../../types/DrawerTypes';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import currentUserFixture from './__fixtures__/currentUser.json';

/** Display labels for the roles defined by the backend. */
const ROLE_LABELS: Record<UserType, string> = {
    farm_owner: 'Farm owner',
    coffee_roaster: 'Coffee roaster',
    system_administrator: 'System admin',
}

/**
 * Fetches the signed-in user for the navigation drawer.
 *
 * While the endpoint is being built, serves the sample response instead.
 * See services/dashboard/__fixtures__/README.md for how the swap works.
 */
export async function getCurrentUser(signal?: AbortSignal): Promise<DrawerUser> {
    const dto = USE_MOCK_DATA
        ? (currentUserFixture as CurrentUserDto)
        : await getJson<CurrentUserDto>('/api/users/me', signal)

    return {
        name: `${dto.first_name} ${dto.last_name}`.trim(),
        role: dto.type,
        roleLabel: ROLE_LABELS[dto.type] ?? dto.type,
        location: dto.city_province ?? '',
        avatarUrl: dto.avatar_url,
    }
}
