import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError, getJson, sendJson, ServerUnreachableError } from '../src/services/apiClient';
import { clearPersistedSession, clearSession, persistSession, setSession, signOut } from '../src/services/auth/session';
import { getConnectivity, reportReachable } from '../src/services/offline/connectivity';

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

const OWNER = { user_id: 1, first_name: 'Robe', last_name: 'A', email: 'r@x.test', type: 'farm_owner' } as never;
const OTHER = { user_id: 2, first_name: 'Rita', last_name: 'R', email: 'rita@x.test', type: 'coffee_roaster' } as never;
const FARMS = [{ farm_id: 1, name: 'Test Farm' }];

function reply(status: number, body: unknown = {}) {
    return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

const fetchMock = jest.fn();
const networkDown = () => Promise.reject(new TypeError('Network request failed'));

/** Wait for the fire-and-forget disk writes a successful GET starts. */
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

beforeEach(async () => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    await AsyncStorage.clear();
    clearSession();
    await clearPersistedSession();
    setSession({ accessToken: 'access', refreshToken: 'refresh', user: OWNER });
});

// Stops the offline probe's timer and resets the shared state between tests
afterEach(() => reportReachable());

test('an unreachable server marks the app offline', async () => {
    fetchMock.mockImplementation(networkDown);

    await expect(getJson('/api/farms')).rejects.toBeInstanceOf(ServerUnreachableError);

    expect(getConnectivity()).toBe('offline');
});

test('a request dropped while the phone switches networks is tried again before going offline', async () => {
    fetchMock.mockImplementationOnce(networkDown).mockResolvedValueOnce(reply(200, FARMS));

    await expect(getJson('/api/farms')).resolves.toEqual(FARMS);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getConnectivity()).toBe('online');
});

test('a dropped write is never sent twice', async () => {
    fetchMock.mockImplementationOnce(networkDown).mockResolvedValueOnce(reply(201, { harvest_id: 7 }));

    await expect(sendJson('/api/harvests', 'POST', { quantity: 5 })).rejects.toBeInstanceOf(ServerUnreachableError);

    expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('a request that timed out is not tried again', async () => {
    const timedOut = Object.assign(new Error('Aborted'), { name: 'AbortError' });
    fetchMock.mockRejectedValue(timedOut);

    // A path nothing has saved, so the failure isn't covered by saved data
    await expect(getJson('/api/harvests')).rejects.toBeInstanceOf(ServerUnreachableError);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getConnectivity()).toBe('offline');
});

test('offline, a screen gets the last data the server sent', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, FARMS));
    await getJson('/api/farms');

    fetchMock.mockImplementation(networkDown);

    await expect(getJson('/api/farms')).resolves.toEqual(FARMS);
});

test('once known to be offline, saved data comes back without waiting on the network', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, FARMS));
    await getJson('/api/farms');
    fetchMock.mockImplementation(networkDown);
    await getJson('/api/farms');
    fetchMock.mockClear();

    await expect(getJson('/api/farms')).resolves.toEqual(FARMS);

    expect(fetchMock).not.toHaveBeenCalled();
});

test('a cloudflare "origin down" page counts as offline, not as a server error', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, FARMS)).mockResolvedValueOnce(reply(530));
    await getJson('/api/farms');

    await expect(getJson('/api/farms')).resolves.toEqual(FARMS);
    expect(getConnectivity()).toBe('offline');
});

test('a real error from the server is not hidden behind saved data', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, FARMS)).mockResolvedValueOnce(reply(404));
    await getJson('/api/farms');

    await expect(getJson('/api/farms')).rejects.toBeInstanceOf(ApiError);
    expect(getConnectivity()).toBe('online');
});

test('a screen cancelling its own request does not mark the app offline', async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })));
    }));

    const request = getJson('/api/farms', controller.signal);
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
    expect(getConnectivity()).toBe('online');
});

test("one user's saved data is never shown to another", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, FARMS));
    await getJson('/api/farms');

    setSession({ accessToken: 'a2', refreshToken: 'r2', user: OTHER });
    fetchMock.mockImplementation(networkDown);

    await expect(getJson('/api/farms')).rejects.toBeInstanceOf(ServerUnreachableError);
});

test('a remembered session keeps its saved data on disk', async () => {
    await persistSession({ accessToken: 'access', refreshToken: 'refresh', user: OWNER });
    fetchMock.mockResolvedValueOnce(reply(200, FARMS));

    await getJson('/api/farms');
    await flush();

    expect(await AsyncStorage.getItem('beanchilling.cache.1./api/farms')).not.toBeNull();
});

test('without "Remember me" nothing is written to disk', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, FARMS));

    await getJson('/api/farms');
    await flush();

    expect(await AsyncStorage.getItem('beanchilling.cache.1./api/farms')).toBeNull();
});

test('signing out wipes the saved data', async () => {
    await persistSession({ accessToken: 'access', refreshToken: 'refresh', user: OWNER });
    fetchMock.mockResolvedValueOnce(reply(200, FARMS));
    await getJson('/api/farms');
    await flush();

    signOut();
    await flush();
    await flush();

    expect(await AsyncStorage.getItem('beanchilling.cache.1./api/farms')).toBeNull();
    setSession({ accessToken: 'access', refreshToken: 'refresh', user: OWNER });
    fetchMock.mockImplementation(networkDown);
    await expect(getJson('/api/farms')).rejects.toBeInstanceOf(ServerUnreachableError);
});
