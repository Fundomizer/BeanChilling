import { API_BASE, USE_MOCK_DATA } from '../../utils/loadEnv';
import { getJson } from '../apiClient';
import { CurrentUserDto } from '../../types/DrawerTypes';
import { UserProfile } from '../../types/ProfileTypes';
import currentUserFixture from './__fixtures__/currentUser.json';

/**
 * Reads the signed-in user's editable details.
 *
 * Shares /api/users/me with getCurrentUser; this mapper just keeps different
 * fields.
 */
export async function getUserProfile(signal?: AbortSignal): Promise<UserProfile> {
    const dto = USE_MOCK_DATA
        ? (currentUserFixture as CurrentUserDto)
        : await getJson<CurrentUserDto>('/api/users/me', signal);

    return {
        fullName: `${dto.first_name} ${dto.last_name}`.trim(),
        email: dto.email ?? '',
        phoneNumber: dto.phone_number ?? '',
        address: dto.address ?? '',
        cityProvince: dto.city_province ?? '',
    };
}

/**
 * Saves the edited details. No-ops while USE_MOCK_API is set.
 */
export async function updateUserProfile(profile: UserProfile): Promise<void> {
    if (USE_MOCK_DATA) return;

    const [firstName, ...rest] = profile.fullName.trim().split(' ');

    const response = await fetch(`${API_BASE}/api/users/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            first_name: firstName ?? '',
            last_name: rest.join(' '),
            email: profile.email,
            phone_number: profile.phoneNumber,
            address: profile.address,
            city_province: profile.cityProvince,
        }),
    });

    if (!response.ok) throw new Error('Could not save your details');
}
