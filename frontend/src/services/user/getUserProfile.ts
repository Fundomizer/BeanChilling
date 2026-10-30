import { USE_MOCK_DATA } from '../../utils/loadEnv';
import { getJson, sendJson } from '../apiClient';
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
        // Older servers don't send it; they always showed the contact details
        showContact: dto.show_contact ?? true,
    };
}

/**
 * Saves the edited details. No-ops while USE_MOCK_API is set.
 */
export async function updateUserProfile(profile: UserProfile): Promise<void> {
    if (USE_MOCK_DATA) return;

    const [firstName, ...rest] = profile.fullName.trim().split(' ');

    await sendJson('/api/users/me', 'PATCH', {
        first_name: firstName ?? '',
        last_name: rest.join(' '),
        email: profile.email,
        phone_number: profile.phoneNumber,
        address: profile.address,
        city_province: profile.cityProvince,
        show_contact: profile.showContact,
    });
}

/**
 * Changes the signed-in user's password (Figure 25/40, "Change Password").
 * Throws ApiError with body.error === "incorrect_password" when the given
 * current password doesn't match, or "validation_error" when the new one
 * fails the length check -- ChangePasswordScreen maps both to copy.
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await sendJson('/api/users/me/password', 'PATCH', {
        current_password: currentPassword,
        new_password: newPassword,
    });
}

/**
 * Deletes the signed-in user's account and everything under it: farms, trees
 * and harvest records (DELETE /api/users/me). The password is asked again.
 * Rejects with the code "incorrect_password" when it doesn't match.
 */
export async function deleteAccount(password: string): Promise<void> {
    await sendJson('/api/users/me', 'DELETE', { password });
}
