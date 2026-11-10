import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearPersistedSession, clearSession, setSession } from '../src/services/auth/session';
import {
    deleteHarvestWithUndo,
    harvestsBeingDeleted,
    undoHarvestDelete,
    flushHarvestDeletes,
} from '../src/services/harvest/deleteHarvest';
import { reportReachable } from '../src/services/offline/connectivity';
import { getOutbox, removeEntry } from '../src/services/offline/outbox';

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
const SAVED = [
    { harvest_id: 7, farm_id: 3, farm_name: 'Highland', harvest_date: '2026-05-01', quantity: 320, unit: 'kg' },
    { harvest_id: 8, farm_id: 3, farm_name: 'Highland', harvest_date: '2026-05-02', quantity: 3200, unit: 'kg' },
];

function reply(status: number, body: unknown = {}) {
    return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => (status === 204 ? '' : JSON.stringify(body)) };
}

let routes: Record<string, () => ReturnType<typeof reply>> = {};
const requests: string[] = [];
const fetchMock = jest.fn(async (url: string, init: { method?: string } = {}) => {
    const key = `${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`;
    requests.push(key);
    const route = routes[key];
    if (!route) throw new TypeError('Network request failed');
    return route();
});

beforeEach(async () => {
    routes = { 'GET /api/harvests': () => reply(200, SAVED) };
    requests.length = 0;
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    await AsyncStorage.clear();
    clearSession();
    await clearPersistedSession();
    setSession({ accessToken: 'access', refreshToken: 'refresh', user: OWNER });
    for (const entry of await getOutbox()) await removeEntry(entry.id);
    for (const id of harvestsBeingDeleted()) undoHarvestDelete(id);
});

afterEach(() => {
    jest.useRealTimers();
    reportReachable();
});

/** QA 2026-11-08 note 5: a delete inside the undo window was dropped when the app closed. */
const typo = { id: '8', farmName: 'Highland', harvestDate: '2026-05-02', quantity: '3200' };

test('leaving the app sends a delete still inside its undo window', async () => {
    routes['DELETE /api/harvests/8'] = () => reply(204);
    deleteHarvestWithUndo(typo);
    expect(requests).not.toContain('DELETE /api/harvests/8');

    await flushHarvestDeletes();

    expect(requests).toContain('DELETE /api/harvests/8');
    expect(harvestsBeingDeleted().has('8')).toBe(false);
});
