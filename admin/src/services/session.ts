const KEY = "admin_session";

export interface AdminSession {
    accessToken: string;
    refreshToken: string;
    user: { first_name: string; last_name: string; email: string } | unknown;
}

export function saveSession(session: AdminSession) {
    sessionStorage.setItem(KEY, JSON.stringify(session));
}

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