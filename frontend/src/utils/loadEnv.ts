import { API_BASE_URL, API_BASE_URL_LOCAL, MAPTILER_KEY, TUNNEL_DISCOVERY_URL, USE_MOCK_API } from '@env';

export const MAPTILER_VECTOR_MAP_KEY = MAPTILER_KEY;

/**
 * Base URL of the Flask server.
 *
 * Falls back to the Android emulator's alias for the host machine, which is
 * where the dev server runs during development. Set API_BASE_URL in .env to
 * point at a deployed server or a physical device's host.
 */
export const API_BASE = API_BASE_URL || 'http://10.0.2.2:5000';

/**
 * Optional second base URL -- a LAN/USB address for the backend, tried by
 * apiClient.ts as a fallback whenever API_BASE (the home-server tunnel) is
 * unreachable. Leave blank in .env to disable the fallback and only ever use
 * API_BASE.
 */
export const API_BASE_LOCAL = API_BASE_URL_LOCAL || '';

/**
 * A GitHub Gist's raw-content URL the home server updates on every start
 * (backend/scripts/publish_tunnel_url.py). When both API_BASE and
 * API_BASE_LOCAL are unreachable, apiClient.ts reads this as a last resort
 * to learn the current tunnel address automatically -- see services/discovery.ts.
 * Blank disables it (falls back to Server Connection needing a manual paste,
 * same as before this existed).
 */
export const TUNNEL_DISCOVERY = TUNNEL_DISCOVERY_URL || '';

/**
 * When true, services return the sample responses in their __fixtures__ folder
 * instead of calling the API. Lets the UI be developed before the endpoints
 * exist. Components are unaffected either way.
 */
export const USE_MOCK_DATA = USE_MOCK_API === 'true';
