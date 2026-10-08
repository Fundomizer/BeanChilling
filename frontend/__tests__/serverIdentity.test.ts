import AsyncStorage from '@react-native-async-storage/async-storage';
import { getKnownServerId, learnServerId, restoreKnownServerId, setKnownServerId } from '../src/services/serverIdentity';

jest.mock('../src/utils/loadEnv', () => ({
    API_BASE: 'http://tunnel.test',
    API_BASE_LOCAL: '',
    TUNNEL_DISCOVERY: '',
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

function reply(body: unknown, status = 200) {
    return { ok: status >= 200 && status < 300, status, json: async () => body };
}

const fetchMock = jest.fn();

beforeEach(async () => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    (AsyncStorage.clear as jest.Mock)();
    await setKnownServerId(null);
});

describe('learnServerId', () => {
    test('remembers the id the current server reports, across a restart', async () => {
        fetchMock.mockResolvedValueOnce(reply({ status: 'ok', server_id: 'home-id' }));

        await learnServerId();
        expect(getKnownServerId()).toBe('home-id');

        await setKnownServerId('home-id'); // as written to disk
        await restoreKnownServerId();
        expect(getKnownServerId()).toBe('home-id');
    });

    // The server's secrets can change (a rebuilt machine); its id changes with
    // them, and the address in use is the ground truth.
    test('at startup a changed id replaces the remembered one', async () => {
        await setKnownServerId('old-id');
        fetchMock.mockResolvedValueOnce(reply({ status: 'ok', server_id: 'new-id' }));

        await learnServerId();

        expect(getKnownServerId()).toBe('new-id');
    });

    test('when the server does not answer, what was remembered is kept', async () => {
        await setKnownServerId('old-id');
        fetchMock.mockRejectedValueOnce(new Error('Network request failed'));

        await learnServerId();

        expect(getKnownServerId()).toBe('old-id');
    });

    test('a server that reports no id leaves what was remembered alone', async () => {
        await setKnownServerId('old-id');
        fetchMock.mockResolvedValueOnce(reply({ status: 'ok' }));

        await learnServerId();

        expect(getKnownServerId()).toBe('old-id');
    });

    test('choosing a new address on purpose forgets the old id even if the new one is silent', async () => {
        await setKnownServerId('old-id');
        fetchMock.mockRejectedValueOnce(new Error('Network request failed'));

        await learnServerId({ replace: true });

        expect(getKnownServerId()).toBeNull();
    });
});
