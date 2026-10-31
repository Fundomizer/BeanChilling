import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearPersistedSession, clearSession, setSession } from '../src/services/auth/session';
import { getHarvests, saveHarvest } from '../src/services/harvest/getHarvests';
import {
    deleteHarvestWithUndo,
    harvestsBeingDeleted,
    subscribeHarvestDeletes,
    undoHarvestDelete,
    UNDO_MS,
} from '../src/services/harvest/deleteHarvest';
import { reportReachable, reportUnreachable } from '../src/services/offline/connectivity';
import { getOutbox, removeEntry } from '../src/services/offline/outbox';
import { syncOutbox } from '../src/services/offline/sync';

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

/** Lets the undo timer fire and every promise behind it settle. */
async function passUndoWindow() {
    jest.advanceTimersByTime(UNDO_MS);
    for (let i = 0; i < 20; i++) await Promise.resolve();
    jest.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve, 20));
}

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

const typo = { id: '8', farmName: 'Highland', harvestDate: '2026-05-02', quantity: '3200' };

test('a deleted record leaves the list at once and is only sent after the undo window', async () => {
    jest.useFakeTimers();
    routes['DELETE /api/harvests/8'] = () => reply(204);

    deleteHarvestWithUndo(typo);
    expect((await getHarvests()).map((h) => h.id)).toEqual(['7']);
    expect(requests).not.toContain('DELETE /api/harvests/8');

    await passUndoWindow();
    expect(requests).toContain('DELETE /api/harvests/8');
    expect(harvestsBeingDeleted().size).toBe(0);
});

test('Undo brings the record back and nothing is sent', async () => {
    jest.useFakeTimers();
    const seen: (string | null)[] = [];
    const stop = subscribeHarvestDeletes((latest) => seen.push(latest?.id ?? null));

    deleteHarvestWithUndo(typo);
    expect(undoHarvestDelete('8')).toBe(true);
    await passUndoWindow();
    stop();

    expect((await getHarvests()).map((h) => h.id)).toEqual(['7', '8']);
    expect(requests).not.toContain('DELETE /api/harvests/8');
    expect(seen).toEqual(['8', null]);
});

test('offline, the delete waits in the outbox, keeps the record hidden, and is sent on sync', async () => {
    jest.useFakeTimers();
    await getHarvests(); // saved on the phone while online
    reportUnreachable();

    deleteHarvestWithUndo(typo);
    await passUndoWindow();

    const outbox = await getOutbox();
    expect(outbox.map((entry) => entry.kind)).toEqual(['harvest.delete']);
    expect((await getHarvests()).map((h) => h.id)).toEqual(['7']);

    reportReachable();
    // Already gone on the server counts as done
    routes['DELETE /api/harvests/8'] = () => reply(404, { error: 'not_found' });
    await syncOutbox();
    expect(await getOutbox()).toEqual([]);
});

test('deleting a record that never uploaded just drops its waiting change', async () => {
    reportUnreachable();
    await saveHarvest({
        id: '', farmId: '3', farmName: 'Highland', harvestDate: '2026-09-25', quantity: '12', unit: 'kg',
        qualityGrade: '', harvestMethod: '', notes: '',
    });
    const [entry] = await getOutbox();
    const localId = `local-${entry.id}`;

    jest.useFakeTimers();
    deleteHarvestWithUndo({ id: localId, farmName: 'Highland', harvestDate: '2026-09-25', quantity: '12' });
    await passUndoWindow();

    expect(await getOutbox()).toEqual([]);
    expect(requests.some((request) => request.startsWith('DELETE'))).toBe(false);
});
