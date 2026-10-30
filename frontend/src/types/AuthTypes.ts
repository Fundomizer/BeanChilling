import { UserType } from './DashboardTypes';

/**
 * Auth contracts for /api/auth/register and /api/auth/login.
 *
 * `AuthUser` deliberately doesn't reuse `DrawerUser`/`UserProfile` -- those
 * are shaped for what a screen displays (full name already joined, role
 * already labeled), while this is what the backend actually returns right
 * after signing in. See services/auth/session.ts for where the tokens end
 * up.
 */

/** Only the two roles a person can self-register as -- System Administrator
 * accounts are provisioned separately (see the backend's UserType). */
// Only farm owners sign up: roasters browse every farm without an account
export type SelfRegisterableRole = 'farm_owner'

export type AuthUser = {
    user_id: number
    first_name: string
    last_name: string
    email: string
    type: UserType
    is_active: boolean
    date_created: string | null
}

export type AuthResponse = {
    user: AuthUser
    access_token: string
    refresh_token: string
}

export type RegisterRequest = {
    first_name: string
    last_name: string
    email: string
    password: string
    type: SelfRegisterableRole
}

export type LoginRequest = {
    email: string
    password: string
}
