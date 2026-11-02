import { Logger } from '@maplibre/maplibre-react-native';

/**
 * MapLibre forwards its native log to the JS console, where every warning
 * and error becomes a LogBox banner in a debug build. Two kinds of message
 * aren't worth one:
 *
 * - Style features this MapLibre build doesn't know. MapTiler's v4 styles use
 *   newer style-spec properties; MapLibre skips them and draws the rest. One
 *   warning per layer, every time a style loads -- thousands in a session,
 *   burying anything real.
 * - A download that failed or was cancelled: a tile, the icon sprite, a font.
 *   The network dropped, or the map was left before it finished loading. The
 *   map carries on without that piece (a missing sprite means no road-shield
 *   icons until the map is reopened), so it's not a bug in the app -- but as
 *   a red "Console Error" banner it covered the tab bar and swallowed taps.
 *
 * Everything else is left exactly as MapLibre reports it.
 */

type MapLibreLog = { message: string; level: string; tag?: string };

const STYLE_SPEC_GAPS = /\[ParseStyle\]: (layer doesn't support this property|source must have tiles)/;
// "Failed to load source … timeout" and "Unable to resolve host" are the tile
// server being out of reach (the emulator's network, or no signal on a farm);
// glClientWaitSync is the emulator's GPU, not the app.
const DOWNLOAD_FAILURES = /Request failed|Failed to load (sprite|tile|glyph|source)|Error processing the request|stream was reset|Unable to resolve host|timeout|glClientWaitSync/;

export type MapLogRoute = 'drop' | 'quiet' | 'default';

/** What to do with one MapLibre log message. */
export function routeMapLog({ message }: MapLibreLog): MapLogRoute {
    if (STYLE_SPEC_GAPS.test(message)) return 'drop';
    if (DOWNLOAD_FAILURES.test(message)) return 'quiet';
    return 'default';
}

let installed = false;

/** Installs the routing above; safe to call more than once. */
export function installMapLogging(): void {
    if (installed) return;
    installed = true;

    Logger.setLogCallback((log: MapLibreLog) => {
        switch (routeMapLog(log)) {
            case 'drop':
                return true;
            case 'quiet':
                // Still visible in the debugger's console, just not as a banner
                console.log(`MapLibre (${log.level}, map download): ${log.message}`);
                return true;
            default:
                return false; // MapLibre's own handling: console.error / console.warn
        }
    });
}
