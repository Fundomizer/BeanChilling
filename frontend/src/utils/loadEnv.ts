import { API_BASE_URL, MAPTILER_KEY, USE_MOCK_API } from '@env';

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
 * When true, services return the sample responses in their __fixtures__ folder
 * instead of calling the API. Lets the UI be developed before the endpoints
 * exist. Components are unaffected either way.
 */
export const USE_MOCK_DATA = USE_MOCK_API === 'true';
