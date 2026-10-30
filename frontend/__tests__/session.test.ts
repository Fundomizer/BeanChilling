import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    getAccessToken,
    persistSession,
    restoreSession,
    setSession,
    setSessionExpiredHandler,
    signOut,
} from '../src/services/auth/session';

jest.mock('@react-native-async-storage/async-storage', () => {
    let store: Record<string, string> = {};
    return {
        __esModule: true,
        default: {
            setItem: jest.fn(async (key: string, value: string) => { store[key] = value; }),
            getItem: jest.fn(async (key: string) => store[key] ?? null),
            removeItem: jest.fn(async (key: string) => { delete store[key]; }),
        },
    };
});

const USER = { user_id: 1, first_name: 'Robe', last_name: 'A', email: 'r@x.test', type: 'farm_owner' } as never;
const SESSION = { accessToken: 'access', refreshToken: 'refresh', user: USER };

const fetchMock = jest.fn(async () => ({ ok: true, status: 204 }));

beforeEach(() => {
    setSessionExpiredHandler(null);
    fetchMock.mockClear();
    global.fetch = fetchMock as never;
});

test('signing out forgets the session in memory and returns to Login', () => {
    const goToLogin = jest.fn();
    setSessionExpiredHandler(goToLogin);
    setSession(SESSION);

    signOut();

    expect(getAccessToken()).toBeNull();
    expect(goToLogin).toHaveBeenCalledTimes(1);
});

test('signing out also removes the remembered session from disk', async () => {
    setSession(SESSION);
    await persistSession(SESSION);
    expect(await restoreSession()).toBe(true);

    signOut();
    await Promise.resolve();

    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('beanchilling.session');
    expect(await restoreSession()).toBe(false);
});

test('signing out with nothing stored does not throw', () => {
    expect(() => signOut()).not.toThrow();
});

test('signing out ends the session on the server with the refresh token', async () => {
    setSession(SESSION);

    signOut();
    await Promise.resolve();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/api\/auth\/logout$/);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer refresh');
    expect(JSON.parse(init.body as string)).toEqual({ access_token: 'access' });
});

test('signing out still works when the server cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Network request failed') as never);
    setSession(SESSION);

    expect(() => signOut()).not.toThrow();
    await new Promise((resolve) => setImmediate(resolve));

    expect(getAccessToken()).toBeNull();
});

test('nothing is sent when nobody was signed in', async () => {
    signOut();
    await Promise.resolve();

    expect(fetchMock).not.toHaveBeenCalled();
});
