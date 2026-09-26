/**
 * The discovery fallback wired into apiClient.ts's fetchWithFallback: when
 * both configured bases fail, it asks the Gist for a newer address and, if
 * that one answers, adopts it. Kept in its own file (its own module mock of
 * loadEnv, with TUNNEL_DISCOVERY set) so apiClient.test.ts's existing mock
 * -- discovery disabled, matching every other test there -- stays untouched.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getJson, retryPreferredBase } from '../src/services/apiClient';
import { getApiBaseOverride, restoreApiBaseOverride, setApiBaseOverride } from '../src/services/apiBaseOverride';
import { clearSession, setSession } from '../src/services/auth/session';
import { reportReachable } from '../src/services/offline/connectivity';
import { setKnownServerId } from '../src/services/serverIdentity';

jest.mock('../src/utils/loadEnv', () => ({
    API_BASE: 'http://tunnel.test',
    API_BASE_LOCAL: 'http://lan.test',
    TUNNEL_DISCOVERY: 'https://gist.githubusercontent.test/raw/tunnel.json',
}));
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

function reply(status: number, body: unknown = {}) {
    return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

const fetchMock = jest.fn();

beforeEach(async () => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    clearSession();
    (AsyncStorage.clear as jest.Mock)();
    // apiBaseOverride's in-memory override and apiClient's preferredBase are
    // both module-level state that outlives a single test -- the previous
    // test's discovered address would otherwise leak into this one. Order
    // matters: clear the override first so getEffectiveApiBase() is back to
    // API_BASE, mark reachable so retryPreferredBase() doesn't fire a stray
    // background probe, then reset preferredBase itself.
    await setApiBaseOverride(null);
    await setKnownServerId(null);
    reportReachable();
    retryPreferredBase();
});

test('when both configured bases fail, a working address from the Gist is discovered and adopted', async () => {
    fetchMock
        .mockRejectedValueOnce(new Error('Network request failed')) // tunnel.test
        .mockRejectedValueOnce(new Error('Network request failed')) // lan.test
        .mockResolvedValueOnce(reply(200, { api_base: 'https://new.trycloudflare.com' })) // the Gist
        .mockResolvedValueOnce(reply(200, [{ farm_id: 1 }])) // new.trycloudflare.com itself

    const result = await getJson('/api/farms')

    expect(result).toEqual([{ farm_id: 1 }])
    expect(fetchMock.mock.calls[3][0]).toBe('https://new.trycloudflare.com/api/farms')
    expect(getApiBaseOverride()).toBe('https://new.trycloudflare.com')
})

test('a discovered address matching what already failed is not retried pointlessly', async () => {
    fetchMock
        .mockRejectedValueOnce(new Error('Network request failed')) // tunnel.test
        .mockRejectedValueOnce(new Error('Network request failed')) // lan.test
        .mockResolvedValueOnce(reply(200, { api_base: 'http://tunnel.test' })) // the Gist -- nothing new

    await expect(getJson('/api/farms')).rejects.toMatchObject({ name: 'ServerUnreachableError' })
    expect(fetchMock).toHaveBeenCalledTimes(3)
})

test('the session is not disturbed by a discovered address -- still sent on the retried request', async () => {
    setSession({ accessToken: 'tok', refreshToken: 'ref', user: { user_id: 1, first_name: 'A', last_name: 'B', email: 'a@b.test', type: 'farm_owner' } as never })
    fetchMock
        .mockRejectedValueOnce(new Error('Network request failed'))
        .mockRejectedValueOnce(new Error('Network request failed'))
        .mockResolvedValueOnce(reply(200, { api_base: 'https://new.trycloudflare.com' }))
        .mockResolvedValueOnce(reply(200, []))

    await getJson('/api/farms')

    const finalCallHeaders = fetchMock.mock.calls[3][1].headers as Record<string, string>
    expect(finalCallHeaders.Authorization).toBe('Bearer tok')
})

describe('a discovered address is only followed when it is the same server', () => {
    const down = () => new Error('Network request failed')

    test('same server id at the new address -> adopted', async () => {
        await setKnownServerId('home-server-id')
        fetchMock
            .mockRejectedValueOnce(down()) // tunnel.test
            .mockRejectedValueOnce(down()) // lan.test
            .mockResolvedValueOnce(reply(200, { api_base: 'https://new.trycloudflare.com' })) // the Gist
            .mockResolvedValueOnce(reply(200, { status: 'ok', server_id: 'home-server-id' })) // its /api/health
            .mockResolvedValueOnce(reply(200, [{ farm_id: 1 }]))

        await expect(getJson('/api/farms')).resolves.toEqual([{ farm_id: 1 }])
        expect(fetchMock.mock.calls[3][0]).toBe('https://new.trycloudflare.com/api/health')
        expect(getApiBaseOverride()).toBe('https://new.trycloudflare.com')
    })

    test('a different server at the new address is never asked for data, and the saved address is kept', async () => {
        await setApiBaseOverride('http://typed.test')
        await setKnownServerId('laptop-server-id')
        retryPreferredBase()
        fetchMock
            .mockRejectedValueOnce(down()) // typed.test
            .mockRejectedValueOnce(down()) // lan.test
            .mockResolvedValueOnce(reply(200, { api_base: 'https://home.trycloudflare.com' })) // the Gist
            .mockResolvedValueOnce(reply(200, { status: 'ok', server_id: 'home-server-id' })) // its /api/health

        await expect(getJson('/api/farms')).rejects.toMatchObject({ name: 'ServerUnreachableError' })
        expect(fetchMock).toHaveBeenCalledTimes(4)
        expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/api/farms') && String(url).startsWith('https://home'))).toBe(false)
        expect(getApiBaseOverride()).toBe('http://typed.test')
    })

    test('an address whose id cannot be read is not followed once an id is known', async () => {
        await setKnownServerId('home-server-id')
        fetchMock
            .mockRejectedValueOnce(down())
            .mockRejectedValueOnce(down())
            .mockResolvedValueOnce(reply(200, { api_base: 'https://old.trycloudflare.com' }))
            .mockResolvedValueOnce(reply(200, { status: 'ok' })) // older server: no server_id

        await expect(getJson('/api/farms')).rejects.toMatchObject({ name: 'ServerUnreachableError' })
        expect(getApiBaseOverride()).toBeNull()
    })

    // The phone that could not get back online after the server's tunnel moved:
    // its saved address had been written by an earlier discovery, and it had
    // never learned an id because the old server reported none.
    test('with no id learned yet, an address saved by an earlier discovery is still replaced', async () => {
        await setApiBaseOverride('http://old-tunnel.test', 'discovery')
        retryPreferredBase()
        fetchMock
            .mockRejectedValueOnce(down()) // old-tunnel.test
            .mockRejectedValueOnce(down()) // lan.test
            .mockResolvedValueOnce(reply(200, { api_base: 'https://new.trycloudflare.com' })) // the Gist
            .mockResolvedValueOnce(reply(200, [{ farm_id: 1 }]))

        await expect(getJson('/api/farms')).resolves.toEqual([{ farm_id: 1 }])
        expect(getApiBaseOverride()).toBe('https://new.trycloudflare.com')
    })

    test('an address saved by an older version, with no source recorded, counts as discovered', async () => {
        await AsyncStorage.setItem('beanchilling.apiBaseOverride', 'http://old-tunnel.test')
        await restoreApiBaseOverride()
        retryPreferredBase()
        fetchMock
            .mockRejectedValueOnce(down())
            .mockRejectedValueOnce(down())
            .mockResolvedValueOnce(reply(200, { api_base: 'https://new.trycloudflare.com' }))
            .mockResolvedValueOnce(reply(200, []))

        await expect(getJson('/api/farms')).resolves.toEqual([])
        expect(getApiBaseOverride()).toBe('https://new.trycloudflare.com')
    })

    test('an address the user typed is remembered as theirs across a restart', async () => {
        await setApiBaseOverride('http://typed.test')
        await restoreApiBaseOverride()
        retryPreferredBase()
        fetchMock
            .mockRejectedValueOnce(down())
            .mockRejectedValueOnce(down())
            .mockResolvedValueOnce(reply(200, { api_base: 'https://home.trycloudflare.com' }))

        await expect(getJson('/api/farms')).rejects.toMatchObject({ name: 'ServerUnreachableError' })
        expect(getApiBaseOverride()).toBe('http://typed.test')
    })

    test('with no id learned yet, an address the user typed is not replaced', async () => {
        await setApiBaseOverride('http://typed.test')
        retryPreferredBase()
        fetchMock
            .mockRejectedValueOnce(down())
            .mockRejectedValueOnce(down())
            .mockResolvedValueOnce(reply(200, { api_base: 'https://home.trycloudflare.com' }))

        await expect(getJson('/api/farms')).rejects.toMatchObject({ name: 'ServerUnreachableError' })
        expect(fetchMock).toHaveBeenCalledTimes(3)
        expect(getApiBaseOverride()).toBe('http://typed.test')
    })
})
