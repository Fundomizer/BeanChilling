import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthUser } from '../../types/AuthTypes';
import { getEffectiveApiBase } from '../apiBaseOverride';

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
// Whether the session on disk should follow changes to the in-memory one
let sessionPersisted = false
let sessionExpiredHandler: (() => void) | null = null

export function setSession(session: Session): void {
    currentSession = session
}

export function clearSession(): void {
    currentSession = null
}

export function getSession(): Session | null {
    return currentSession
}

/**
 * Whether the signed-in user is a farm owner -- the only role that can add or
 * change farms, trees and harvests. Roasters (and anyone else) get a read-only
 * app; the server enforces the same rule, this just hides the buttons.
 */
export function isFarmOwner(): boolean {
    return currentSession?.user.type === 'farm_owner'
}

/**
 * Whether nobody is signed in -- someone browsing farms without an account.
 * They get the farm list, maps and tree details read-only; everything else
 * needs an account (the server enforces the same rule).
 */
export function isGuest(): boolean {
    return currentSession === null
}

export function getAccessToken(): string | null {
    return currentSession?.accessToken ?? null
}

/** Saves the current session so it survives an app restart. */
export async function persistSession(session: Session): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    sessionPersisted = true
}

/** Forgets any persisted session, e.g. on logout. */
export async function clearPersistedSession(): Promise<void> {
    sessionPersisted = false
    await AsyncStorage.removeItem(STORAGE_KEY)
}

/**
 * Swaps in a freshly refreshed access token, keeping the refresh token and
 * user. Writes through to disk too when this session is a remembered one, so
 * the next app start doesn't restore the stale token.
 */
export async function setAccessToken(accessToken: string): Promise<void> {
    if (!currentSession) return

    currentSession = { ...currentSession, accessToken }
    if (sessionPersisted) await persistSession(currentSession)
}

/** Registered once by the navigation root so an expired session can send the user to Login. */
export function setSessionExpiredHandler(handler: (() => void) | null): void {
    sessionExpiredHandler = handler
}

/**
 * The refresh token was rejected -- the session can't be revived, so forget
 * it everywhere and let the app return to the login screen.
 */
export function expireSession(): void {
    clearSession()
    clearPersistedSession().catch(() => {})
    sessionExpiredHandler?.()
}

/** Whether this session is saved on disk ("Remember me" was checked). */
export function isSessionRemembered(): boolean {
    return sessionPersisted
}

const signOutListeners = new Set<(userId: number) => void>()

/**
 * Runs `listener` with the user's id when they sign out, so data kept for
 * them on the phone (e.g. the offline cache) can be wiped. Not run when a
 * session merely expires: that user signs back in and still owns it.
 */
export function addSignOutListener(listener: (userId: number) => void): () => void {
    signOutListeners.add(listener)
    return () => {
        signOutListeners.delete(listener)
    }
}

/**
 * The user chose to sign out. Same outcome as an expired session -- forgotten
 * in memory and on disk, and back to the login screen -- so it shares the path.
 * The server is told too, so the tokens stop working there as well (a copy of
 * them can't be reused); that call doesn't hold up signing out, and if it
 * can't get through (offline) the tokens simply run out on their own.
 */
export function signOut(): void {
    const session = currentSession
    if (session) signOutListeners.forEach((listener) => listener(session.user.user_id))
    expireSession()
    if (session) endSessionOnServer(session)
}

/**
 * POST /api/auth/logout with the refresh token, which outlives the access
 * token, so this still works when the hour-long access token has expired.
 */
function endSessionOnServer(session: Session): void {
    // Inside a promise so nothing it throws can interrupt signing out
    Promise.resolve().then(() => fetch(`${getEffectiveApiBase()}/api/auth/logout`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${session.refreshToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ access_token: session.accessToken }),
    })).catch(() => {})
}

/**
 * Loads a persisted session into memory on app startup, before RootNav
 * decides whether to open on Auth or Home. Returns whether one was found.
 *
 * The restored access token may well have expired (they last an hour, see
 * backend/app/config.py) -- that's fine: the first request that comes back
 * 401 refreshes it with the stored refresh token (see apiClient.ts).
 */
export async function restoreSession(): Promise<boolean> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    if (!raw) return false

    try {
        currentSession = JSON.parse(raw) as Session
        sessionPersisted = true
        return true
    } catch {
        await clearPersistedSession()
        return false
    }
}
