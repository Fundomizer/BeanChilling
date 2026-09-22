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

beforeEach(() => {
    setSessionExpiredHandler(null);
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
