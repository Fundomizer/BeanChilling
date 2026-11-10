import AsyncStorage from '@react-native-async-storage/async-storage';
import { getJson } from '../src/services/apiClient';
import { clearPersistedSession, clearSession, getSession, setSession, setSessionExpiredHandler } from '../src/services/auth/session';

jest.mock('../src/utils/loadEnv', () => ({ API_BASE: 'http://api.test' }));
jest.mock('@react-native-async-storage/async-storage', () => {
    let store: Record<string, string> = {};
    return {
        __esModule: true,
        default: {
            setItem: jest.fn(async (key: string, value: string) => { store[key] = value; }),
            getItem: jest.fn(async (key: string) => store[key] ?? null),
            removeItem: jest.fn(async (key: string) => { delete store[key]; }),
            clear: jest.fn(async () => { store = {}; }),
        },
    };
});

/** QA 2026-11-08 finding 2: a token the server can't read (422) left the app half signed in. */
const OWNER = { user_id: 1, first_name: 'Robe', last_name: 'A', email: 'r@x.test', type: 'farm_owner' } as never;
const reply = (status: number, body: unknown = {}) =>
    ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
const fetchMock = jest.fn();

beforeEach(async () => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    await AsyncStorage.clear();
    clearSession();
    await clearPersistedSession();
    setSession({ accessToken: 'old', refreshToken: 'old-refresh', user: OWNER });
});

test('a 422 on a signed-in call refreshes, and a rejected refresh signs out', async () => {
    const expired = jest.fn();
    setSessionExpiredHandler(expired);
    fetchMock.mockImplementation(async (url: string) =>
        url.includes('/refresh') ? reply(422, { msg: 'Signature verification failed' }) : reply(422, { msg: 'Signature verification failed' }));

    await expect(getJson('/api/farms')).rejects.toBeDefined();

    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/refresh'))).toBe(true);
    expect(getSession()).toBeNull();
    expect(expired).toHaveBeenCalled();
    setSessionExpiredHandler(null);
});

test('a 422 that a refresh fixes is replayed and succeeds', async () => {
    let first = true;
    fetchMock.mockImplementation(async (url: string) => {
        if (String(url).includes('/refresh')) return reply(200, { access_token: 'new' });
        if (first) { first = false; return reply(422, { msg: 'Signature verification failed' }); }
        return reply(200, [{ farm_id: 1 }]);
    });

    await expect(getJson('/api/farms')).resolves.toEqual([{ farm_id: 1 }]);
    expect(getSession()).not.toBeNull();
});
