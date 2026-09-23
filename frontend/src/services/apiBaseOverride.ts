import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE } from '../utils/loadEnv';

/**
 * Alpha-only escape hatch: lets a signed-in user override the server URL
 * baked into the app at build time (Settings -> Server Connection), without
 * needing a new release APK. Exists because a free Cloudflare quick tunnel's
 * URL changes every time it restarts on the home server -- until that's
 * replaced with a stable named-tunnel domain, this is how a URL change gets
 * applied without rebuilding and redistributing the app to everyone testing
 * it. Not part of the thesis's documented UI (see SettingsScreen's Figma
 * frame references) -- a temporary measure for the alpha period.
 */
const STORAGE_KEY = 'beanchilling.apiBaseOverride'

let override: string | null = null

/** The URL apiClient.ts/photoStorage.ts should actually use as the primary base. */
export function getEffectiveApiBase(): string {
    return override || API_BASE
}

export function getApiBaseOverride(): string | null {
    return override
}

/** Saves (or clears, with null/blank) the override so it survives an app restart. */
export async function setApiBaseOverride(url: string | null): Promise<void> {
    const trimmed = url?.trim() || null
    override = trimmed
    if (trimmed) await AsyncStorage.setItem(STORAGE_KEY, trimmed)
    else await AsyncStorage.removeItem(STORAGE_KEY)
}

/** Loads a saved override into memory on app startup, before any request fires. */
export async function restoreApiBaseOverride(): Promise<void> {
    override = await AsyncStorage.getItem(STORAGE_KEY)
}
