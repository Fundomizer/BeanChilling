import { postJson } from '../apiClient';
import { AuthResponse, AuthUser, RegisterRequest, SelfRegisterableRole } from '../../types/AuthTypes';
import { setSession } from './session';

/**
 * Registers against POST /api/auth/register. `confirmPassword` matching
 * `password` is checked by the caller (SignupScreen) before this is ever
 * called -- the backend only ever sees `password` once, since confirmation
 * is a UI concern, not part of the API contract.
 *
 * Throws ApiError on a non-2xx response (email_already_registered,
 * validation_error). On success, stashes the tokens in the in-memory
 * session (see session.ts) and returns the user.
 */
export async function signup(
    firstName: string,
    lastName: string,
    email: string,
    password: string,
    role: SelfRegisterableRole = "farm_owner",
): Promise<AuthUser> {
    const body: RegisterRequest = {
        first_name: firstName,
        last_name: lastName,
        email,
        password,
        type: role,
    }
    const data = await postJson<AuthResponse>('/api/auth/register', body)

    setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: data.user,
    })

    return data.user
}
