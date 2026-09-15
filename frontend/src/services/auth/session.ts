import { AuthUser } from '../../types/AuthTypes';

/**
 * Holds the signed-in user's tokens and profile after login/signup.
 *
 * In-memory only for now -- cleared on app reload or restart. That's a real
 * limitation (no "stay logged in" yet), not an oversight: persisting this
 * needs a storage library (e.g. AsyncStorage), which is a native module.
 * This machine doesn't have the Android SDK set up yet to verify a native
 * module actually links and builds, so adding one now would be an unverified
 * dependency. Swap this module for persistent storage once device/emulator
 * testing is possible.
 */
type Session = {
    accessToken: string
    refreshToken: string
    user: AuthUser
}

let currentSession: Session | null = null

export function setSession(session: Session): void {
    currentSession = session
}

export function clearSession(): void {
    currentSession = null
}

export function getSession(): Session | null {
    return currentSession
}

export function getAccessToken(): string | null {
    return currentSession?.accessToken ?? null
}
