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
const SOURCE_KEY = 'beanchilling.apiBaseOverrideSource'

/**
 * Who set the override: the user, typing it into Server Connection, or the
 * app itself, adopting the address the home server published (see
 * apiClient.ts). Only the first is a decision the app must not undo on its own.
 * An override saved before this was recorded has no source and counts as
 * discovered -- until then discovery was the only thing that changed it
 * without the user, so following it is no worse than what the app always did.
 */
export type OverrideSource = 'user' | 'discovery'

let override: string | null = null
let source: OverrideSource = 'discovery'

/** The URL apiClient.ts/photoStorage.ts should actually use as the primary base. */
export function getEffectiveApiBase(): string {
    return override || API_BASE
}

export function getApiBaseOverride(): string | null {
    return override
}

/** True only for an address the user typed themselves. */
export function isUserChosenOverride(): boolean {
    return override !== null && source === 'user'
}

/** Saves (or clears, with null/blank) the override so it survives an app restart. */
export async function setApiBaseOverride(url: string | null, from: OverrideSource = 'user'): Promise<void> {
    const trimmed = url?.trim() || null
    override = trimmed
    source = from
    if (trimmed) {
        await AsyncStorage.setItem(STORAGE_KEY, trimmed)
        await AsyncStorage.setItem(SOURCE_KEY, from)
    } else {
        await AsyncStorage.removeItem(STORAGE_KEY)
        await AsyncStorage.removeItem(SOURCE_KEY)
    }
}

/** Loads a saved override into memory on app startup, before any request fires. */
export async function restoreApiBaseOverride(): Promise<void> {
    override = await AsyncStorage.getItem(STORAGE_KEY)
    source = (await AsyncStorage.getItem(SOURCE_KEY)) === 'user' ? 'user' : 'discovery'
}
