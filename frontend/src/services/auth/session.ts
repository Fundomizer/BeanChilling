import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthUser } from '../../types/AuthTypes';

/**
 * Holds the signed-in user's tokens and profile after login/signup.
 *
 * Kept in memory as the source of truth for the running app (every request
 * reads getAccessToken() synchronously). Persisting to AsyncStorage is
 * opt-in -- only done when the user checks "Remember me" at login -- so an
 * unchecked login still forgets the session on app restart, matching what
 * the checkbox says it does.
 */
const STORAGE_KEY = 'beanchilling.session'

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

/** Saves the current session so it survives an app restart. */
export async function persistSession(session: Session): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

/** Forgets any persisted session, e.g. on logout. */
export async function clearPersistedSession(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY)
}

/**
 * Loads a persisted session into memory on app startup, before RootNav
 * decides whether to open on Auth or Home. Returns whether one was found.
 *
 * Access tokens expire after an hour (see backend/app/config.py) -- a
 * restored session that's gone stale isn't detected here, since that needs
 * an actual request to fail. The first API call after restoring will 401 in
 * that case; wiring a refresh-token retry for that is a follow-up, not done
 * here.
 */
export async function restoreSession(): Promise<boolean> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    if (!raw) return false

    try {
        currentSession = JSON.parse(raw) as Session
        return true
    } catch {
        await clearPersistedSession()
        return false
    }
}
