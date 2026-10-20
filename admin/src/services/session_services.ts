// Session handling
const KEY = "admin_session";

/**
 * Data you can fetch from a session.
 */
export interface AdminSession {
    accessToken: string;
    refreshToken: string;
    user: { first_name: string; last_name: string; email: string };
}

export function saveSession(session: AdminSession) {
    sessionStorage.setItem(KEY, JSON.stringify(session));
}

/**
 * Use this if you want to fetch data from the session data.
 * See @see AdminSession for the data you can get to fetch.
 * @returns Returns the JSON format of the session storage
 */
export function loadSession(): AdminSession | null {
    try {
        const raw = sessionStorage.getItem(KEY);
        return raw ? (JSON.parse(raw) as AdminSession) : null;
    } catch {
        return null;
    }
}

export function clearSession() {
    sessionStorage.removeItem(KEY);
}