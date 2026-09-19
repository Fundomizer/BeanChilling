import { postJson } from '../apiClient';
import { AuthResponse, AuthUser, LoginRequest } from '../../types/AuthTypes';
import { persistSession, setSession } from './session';

/**
 * Logs in against POST /api/auth/login. Throws ApiError on a non-2xx
 * response (invalid_credentials, account_suspended, validation_error) --
 * callers read `error.body?.error` for which one. On success, stashes the
 * tokens in the in-memory session (see session.ts) and returns the user.
 *
 * `rememberMe` also persists it to disk so it survives an app restart --
 * skipped when false, so an unchecked login stays in-memory only.
 */
export async function login(email: string, password: string, rememberMe: boolean): Promise<AuthUser> {
    const body: LoginRequest = { email, password }
    const data = await postJson<AuthResponse>('/api/auth/login', body)

    const session = {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: data.user,
    }
    setSession(session)
    if (rememberMe) await persistSession(session)

    return data.user
}
