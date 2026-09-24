import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError, getJson, sendJson } from '../src/services/apiClient';
import {
    clearSession,
    getAccessToken,
    persistSession,
    setSession,
    setSessionExpiredHandler,
} from '../src/services/auth/session';
import { reportReachable } from '../src/services/offline/connectivity';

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

const USER = { user_id: 1, first_name: 'Robe', last_name: 'A', email: 'r@x.test', type: 'farm_owner' } as never;

function reply(status: number, body: unknown = {}) {
    return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

const fetchMock = jest.fn();

beforeEach(() => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    clearSession();
    setSessionExpiredHandler(null);
    setSession({ accessToken: 'old-access', refreshToken: 'the-refresh', user: USER });
    // A test that can't reach the server leaves the app offline, where reads
    // come from the phone; start each test online again.
    reportReachable();
});

function authHeaderOf(callIndex: number): string | undefined {
    return fetchMock.mock.calls[callIndex][1].headers.Authorization;
}

test('sends the access token as a bearer header', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, [{ farm_id: 1 }]));

    await getJson('/api/farms');

    expect(authHeaderOf(0)).toBe('Bearer old-access');
});

test('an expired access token is refreshed and the request replayed transparently', async () => {
    fetchMock
        .mockResolvedValueOnce(reply(401))
        .mockResolvedValueOnce(reply(200, { access_token: 'new-access' }))
        .mockResolvedValueOnce(reply(200, [{ farm_id: 1 }]));

    const result = await getJson('/api/farms');

    expect(result).toEqual([{ farm_id: 1 }]);
    expect(fetchMock.mock.calls[1][0]).toBe('http://api.test/api/auth/refresh');
    expect(authHeaderOf(1)).toBe('Bearer the-refresh');
    expect(authHeaderOf(2)).toBe('Bearer new-access');
    expect(getAccessToken()).toBe('new-access');
});

test('a replayed write keeps its method and body', async () => {
    fetchMock
        .mockResolvedValueOnce(reply(401))
        .mockResolvedValueOnce(reply(200, { access_token: 'new-access' }))
        .mockResolvedValueOnce(reply(201, { harvest_id: 7 }));

    await sendJson('/api/harvests', 'POST', { quantity: 5 });

    const replay = fetchMock.mock.calls[2];
    expect(replay[1].method).toBe('POST');
    expect(replay[1].body).toBe(JSON.stringify({ quantity: 5 }));
});

test('several requests expiring together only refresh once', async () => {
    fetchMock.mockImplementation(async (url: string, init: { headers: Record<string, string> }) => {
        if (url.endsWith('/api/auth/refresh')) return reply(200, { access_token: 'new-access' });
        return init.headers.Authorization === 'Bearer new-access' ? reply(200, []) : reply(401);
    });

    await Promise.all([getJson('/api/farms'), getJson('/api/harvests'), getJson('/api/harvests/options')]);

    const refreshCalls = fetchMock.mock.calls.filter(([url]) => url.endsWith('/api/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
});

test('a rejected refresh token expires the session and reports the original 401', async () => {
    const onExpired = jest.fn();
    setSessionExpiredHandler(onExpired);
    fetchMock.mockResolvedValueOnce(reply(401)).mockResolvedValueOnce(reply(401));

    await expect(getJson('/api/farms')).rejects.toMatchObject({ status: 401 });

    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
});

test('being unable to reach the server during a refresh does not sign the user out', async () => {
    const onExpired = jest.fn();
    setSessionExpiredHandler(onExpired);
    fetchMock.mockResolvedValueOnce(reply(401)).mockRejectedValueOnce(new Error('Network request failed'));

    await expect(getJson('/api/farms')).rejects.toMatchObject({ status: 401 });

    expect(onExpired).not.toHaveBeenCalled();
    expect(getAccessToken()).toBe('old-access');
});

test('a remembered session has its refreshed token written back to disk', async () => {
    await persistSession({ accessToken: 'old-access', refreshToken: 'the-refresh', user: USER });
    fetchMock
        .mockResolvedValueOnce(reply(401))
        .mockResolvedValueOnce(reply(200, { access_token: 'new-access' }))
        .mockResolvedValueOnce(reply(200, []));

    await getJson('/api/farms');

    // The session's own entry -- the response cache writes to disk as well
    const sessionWrites = (AsyncStorage.setItem as jest.Mock).mock.calls.filter(([key]) => key === 'beanchilling.session');
    const saved = JSON.parse(sessionWrites.at(-1)[1]);
    expect(saved.accessToken).toBe('new-access');
    expect(saved.refreshToken).toBe('the-refresh');
});

test('without a session a 401 is just an error, with no refresh attempt', async () => {
    clearSession();
    fetchMock.mockResolvedValueOnce(reply(401));

    await expect(getJson('/api/farms')).rejects.toMatchObject({ status: 401 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('a rejected write carries the error body from the server so a form can show the reason', async () => {
    const body = { error: 'validation_error', details: { permissions: ['No coffee roaster account for a@b.test.'] } };
    fetchMock.mockResolvedValueOnce(reply(400, body));

    const failure = await sendJson('/api/farms/2', 'PATCH', { permissions: ['a@b.test'] }).catch((e) => e) as ApiError;

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure.status).toBe(400);
    expect(failure.body).toEqual(body);
});

test('a rejected write with no JSON body still throws, with an empty body', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => { throw new Error('not json'); }, text: async () => '' });

    const failure = await sendJson('/api/farms/2', 'DELETE').catch((e) => e) as ApiError;

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure.body).toBeUndefined();
});
