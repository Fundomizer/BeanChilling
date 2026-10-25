import { env } from "@/config/env.ts";

let current: Promise<string> | null = null;

/**
 * Reads the backend's current address from the team Gist.
 *
 * The home server sits behind a Cloudflare quick tunnel whose URL changes every
 * time the tunnel restarts; the server publishes the new one to the Gist (the
 * same file the mobile app reads). Returns null if discovery is off or anything
 * goes wrong, so the caller can fall back to `VITE_API_BASE_URL`.
 */
async function discoverApiBase(): Promise<string | null> {
    if (!env.tunnelDiscoveryUrl) return null;
    try {
        // The Gist's raw file is cached for a few minutes; the query string skips that
        const res = await fetch(`${env.tunnelDiscoveryUrl}?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return null;
        const { api_base } = await res.json();
        if (typeof api_base !== "string" || !api_base.startsWith("https://")) return null;
        return api_base.replace(/\/+$/, "");
    } catch {
        return null;
    }
}

/**
 * The base URL every API request goes to: the address in the Gist when
 * `VITE_TUNNEL_DISCOVERY_URL` is set, otherwise `VITE_API_BASE_URL` (empty means
 * same origin, i.e. Vite's `/api` proxy during `npm run dev`).
 *
 * Looked up once and shared by every request until `forgetApiBase()` is called.
 */
export function getApiBase(): Promise<string> {
    current ??= discoverApiBase().then((found) => found ?? env.apiBaseUrl);
    return current;
}

/** Makes the next `getApiBase()` look the address up again. */
export function forgetApiBase() {
    current = null;
}
