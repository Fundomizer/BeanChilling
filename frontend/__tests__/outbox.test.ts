import AsyncStorage from '@react-native-async-storage/async-storage';
import { getJson } from '../src/services/apiClient';
import { clearPersistedSession, clearSession, setSession, signOut } from '../src/services/auth/session';
import { getHarvest, getHarvests, saveHarvest } from '../src/services/harvest/getHarvests';
import { reportReachable, reportUnreachable } from '../src/services/offline/connectivity';
import { enqueue, getOutbox, removeEntry } from '../src/services/offline/outbox';
import { applyPending } from '../src/services/offline/pendingOverlay';
import { confirmTreeVariety, discardChange, pendingChangeFor, retryChange, syncOutbox } from '../src/services/offline/sync';
import { classifyLeaf } from '../src/services/scanner/classifyLeaf';
import { uploadTreePhoto } from '../src/services/photos/photoStorage';
import { HarvestRecord } from '../src/types/HarvestTypes';
import { CoffeeTree } from '../src/types/GISTypes';
import { deleteCoffeeTree, getCoffeeMarkers, queueNewTree, saveTreeEdit } from '../src/services/gis/getCoffeeMarkers';
import { copyFile } from '@dr.pogodin/react-native-fs';
import { getAddressForCoordinates } from '../src/services/gis/geocoding';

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
jest.mock('../src/services/scanner/classifyLeaf', () => ({ classifyLeaf: jest.fn() }));
jest.mock('../src/services/gis/geocoding', () => ({ getAddressForCoordinates: jest.fn(async () => null) }));
jest.mock('../src/services/photos/photoStorage', () => ({
    uploadTreePhoto: jest.fn(async (farmId: string, _uri: string, kind: string) => `/farms/${farmId}/${kind}-1.jpg`),
    photoSource: jest.fn(),
}));

const OWNER = { user_id: 1, first_name: 'Robe', last_name: 'A', email: 'r@x.test', type: 'farm_owner' } as never;
const OTHER = { user_id: 2, first_name: 'Rita', last_name: 'R', email: 'rita@x.test', type: 'farm_owner' } as never;

const SAVED_HARVEST = {
    harvest_id: 7, farm_id: 3, farm_name: 'Highland', harvest_date: '2026-09-01', quantity: 40,
    unit: 'kg', quality_grade: 'A', harvest_method: 'Selective picking', notes: '',
};

function record(overrides: Partial<HarvestRecord> = {}): HarvestRecord {
    return {
        id: '', farmId: '3', farmName: 'Highland', harvestDate: '2026-09-25', quantity: '12', unit: 'kg',
        qualityGrade: 'A', harvestMethod: 'Selective picking', notes: '', ...overrides,
    };
}

function reply(status: number, body: unknown = {}) {
    return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

/** A fake server: `routes` maps "METHOD /path" to a reply; anything else is a network failure. */
let routes: Record<string, () => ReturnType<typeof reply>> = {};
const requests: string[] = [];
const fetchMock = jest.fn(async (url: string, init: { method?: string } = {}) => {
    const key = `${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`;
    requests.push(key);
    const route = routes[key];
    if (!route) throw new TypeError('Network request failed');
    return route();
});

async function goOffline() {
    reportUnreachable();
}

beforeEach(async () => {
    routes = {};
    requests.length = 0;
    fetchMock.mockClear();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    await AsyncStorage.clear();
    clearSession();
    await clearPersistedSession();
    setSession({ accessToken: 'access', refreshToken: 'refresh', user: OWNER });
    for (const entry of await getOutbox()) await removeEntry(entry.id);
    (classifyLeaf as jest.Mock).mockReset();
    (uploadTreePhoto as jest.Mock).mockClear();
});

afterEach(() => reportReachable());

describe('saving while offline', () => {
    test('a new harvest is kept on the phone instead of failing, and listed as waiting', async () => {
        routes['GET /api/harvests'] = () => reply(200, [SAVED_HARVEST]);
        await getHarvests(); // what the phone saved while online
        await goOffline();

        await expect(saveHarvest(record())).resolves.toBe('queued');

        const list = await getHarvests();
        expect(list.map((h) => [h.harvestDate, h.syncState])).toEqual([
            ['2026-09-25', 'pending'],
            ['2026-09-01', undefined],
        ]);
    });

    test('online, a save goes straight to the server and nothing is queued', async () => {
        routes['POST /api/harvests'] = () => reply(201, SAVED_HARVEST);

        await expect(saveHarvest(record())).resolves.toBe('saved');
        expect(await getOutbox()).toEqual([]);
    });

    test('a record from the 3-field form is sent in kg without an empty grade or method', async () => {
        let sent: Record<string, unknown> = {};
        fetchMock.mockImplementationOnce(async (_url: string, init: { method?: string; body?: string } = {}) => {
            sent = JSON.parse(init.body ?? '{}');
            return reply(201, SAVED_HARVEST);
        });

        await saveHarvest(record({ unit: '', qualityGrade: '', harvestMethod: '' }));

        expect(sent).toEqual({ farm_id: 3, harvest_date: '2026-09-25', quantity: 12, unit: 'kg', notes: '' });
    });

    test('a server that stops answering mid-save queues the change', async () => {
        await expect(saveHarvest(record())).resolves.toBe('queued');
        expect((await getOutbox())[0].kind).toBe('harvest.create');
    });

    test('a validation error is still an error, not something to retry later', async () => {
        routes['POST /api/harvests'] = () => reply(400, { error: 'validation_error', details: { quantity: ['Bad'] } });

        await expect(saveHarvest(record())).rejects.toMatchObject({ status: 400 });
        expect(await getOutbox()).toEqual([]);
    });

    test('an edit made offline shows over the saved record, and the record opens read-only', async () => {
        routes['GET /api/harvests/7'] = () => reply(200, SAVED_HARVEST);
        await getHarvest('7');
        await goOffline();

        await saveHarvest(record({ id: '7', quantity: '55' }));

        const edited = await getHarvest('7');
        expect([edited.quantity, edited.syncState]).toEqual(['55', 'pending']);
    });

    test('a record made offline can be opened from the outbox alone', async () => {
        await goOffline();
        await saveHarvest(record({ quantity: '9' }));
        const [entry] = await getOutbox();

        const opened = await getHarvest(`local-${entry.id}`);
        expect([opened.quantity, opened.syncState]).toEqual(['9', 'pending']);
    });
});

describe('uploading once back online', () => {
    test('queued changes are sent oldest first and leave the outbox', async () => {
        await goOffline();
        await saveHarvest(record({ harvestDate: '2026-09-20' }));
        await saveHarvest(record({ id: '7', harvestDate: '2026-09-21' }));
        routes['POST /api/harvests'] = () => reply(201, SAVED_HARVEST);
        routes['PATCH /api/harvests/7'] = () => reply(200, SAVED_HARVEST);
        reportReachable();

        await syncOutbox();

        expect(requests).toEqual(['POST /api/harvests', 'PATCH /api/harvests/7']);
        expect(await getOutbox()).toEqual([]);
    });

    test('still unreachable: everything stays, in order, for next time', async () => {
        await goOffline();
        await saveHarvest(record());
        reportReachable(); // the probe thought it was back, but it isn't

        await syncOutbox();

        const entries = await getOutbox();
        expect(entries.map((e) => e.status)).toEqual(['pending']);
    });

    test('a server problem (5xx) is retried later rather than blamed on the change', async () => {
        await goOffline();
        await saveHarvest(record());
        routes['POST /api/harvests'] = () => reply(500);
        reportReachable();

        await syncOutbox();

        expect((await getOutbox())[0].status).toBe('pending');
    });

    test('a change the server turns down is kept with the reason, and the rest still upload', async () => {
        await goOffline();
        await saveHarvest(record({ id: '7' }));
        await saveHarvest(record());
        routes['PATCH /api/harvests/7'] = () => reply(404, { error: 'not_found' });
        routes['POST /api/harvests'] = () => reply(201, SAVED_HARVEST);
        reportReachable();

        await syncOutbox();

        const entries = await getOutbox();
        expect(entries).toHaveLength(1);
        expect(entries[0]).toMatchObject({ kind: 'harvest.update', status: 'needs-attention' });
        expect(entries[0].problem).toBeTruthy();
    });

    test('a turned-down change can be tried again, or discarded', async () => {
        await goOffline();
        await saveHarvest(record({ id: '7' }));
        routes['PATCH /api/harvests/7'] = () => reply(404, { error: 'not_found' });
        reportReachable();
        await syncOutbox();
        const [stuck] = await getOutbox();

        routes['PATCH /api/harvests/7'] = () => reply(200, SAVED_HARVEST);
        await retryChange(stuck);
        await syncOutbox();
        expect(await getOutbox()).toEqual([]);

        await goOffline();
        await saveHarvest(record());
        const [another] = await getOutbox();
        await discardChange(another);
        expect(await getOutbox()).toEqual([]);
    });

    test('pendingChangeFor finds the change behind a record on screen', async () => {
        await goOffline();
        await saveHarvest(record({ id: '7' }));
        await saveHarvest(record());
        const [edit, created] = await getOutbox();

        expect((await pendingChangeFor('harvest', '7'))?.id).toBe(edit.id);
        expect((await pendingChangeFor('harvest', `local-${created.id}`))?.id).toBe(created.id);
        expect(await pendingChangeFor('harvest', '8')).toBeNull();
    });
});

describe('a tree added offline', () => {
    async function queueTree() {
        return enqueue({
            kind: 'tree.create',
            farmId: '3',
            farmName: 'Highland',
            body: { name: 'Arabica 9', type: 'arabica', date_planted: '2025-01-01', lat: 16.4, lng: 120.6 },
            treePhoto: '/documents/outbox/a-tree.jpg',
            leafPhoto: '/documents/outbox/a-leaf.jpg',
            varietyConfirmed: false,
        });
    }

    test('is classified once online, then waits for the farmer instead of uploading', async () => {
        await queueTree();
        (classifyLeaf as jest.Mock).mockResolvedValue({ variety: 'robusta', confidence: 0.8 });

        await syncOutbox();

        const [entry] = await getOutbox();
        expect(entry).toMatchObject({ status: 'awaiting-confirmation', suggestion: { variety: 'robusta', confidence: 0.8 } });
        expect(requests).not.toContain('POST /api/farms/3/coffee-trees');
    });

    test('uploads its photos and the confirmed variety once the farmer confirms', async () => {
        await queueTree();
        (classifyLeaf as jest.Mock).mockResolvedValue({ variety: 'robusta', confidence: 0.8 });
        await syncOutbox();
        let body: Record<string, unknown> = {};
        routes['POST /api/farms/3/coffee-trees'] = () => reply(201, {});
        fetchMock.mockImplementationOnce(async (url: string, init: { method?: string; body?: string } = {}) => {
            body = JSON.parse(init.body ?? '{}');
            requests.push(`${init.method} ${url}`);
            return reply(201, {});
        });

        const [entry] = await getOutbox();
        await confirmTreeVariety(entry, 'robusta');
        await syncOutbox();

        expect(body).toMatchObject({
            name: 'Arabica 9',
            type: 'robusta',
            tree_photo_path: '/farms/3/tree-1.jpg',
            leaf_photo_path: '/farms/3/leaf-1.jpg',
        });
        expect(await getOutbox()).toEqual([]);
    });

    async function confirmAndCaptureUpload() {
        (classifyLeaf as jest.Mock).mockResolvedValue({ variety: 'arabica', confidence: 0.8 });
        await syncOutbox();
        let body: Record<string, unknown> = {};
        fetchMock.mockImplementationOnce(async (url: string, init: { method?: string; body?: string } = {}) => {
            body = JSON.parse(init.body ?? '{}');
            requests.push(`${init.method} ${url}`);
            return reply(201, {});
        });
        const [entry] = await getOutbox();
        await confirmTreeVariety(entry, 'arabica');
        await syncOutbox();
        return body;
    }

    test('looks up its address from the saved GPS coordinates before uploading', async () => {
        await queueTree();
        (getAddressForCoordinates as jest.Mock).mockResolvedValueOnce('Kennon Road, Benguet');

        const body = await confirmAndCaptureUpload();

        expect(getAddressForCoordinates).toHaveBeenCalledWith([120.6, 16.4]);
        expect(body).toMatchObject({ lat: 16.4, lng: 120.6, address: 'Kennon Road, Benguet' });
    });

    test('still uploads without an address if the lookup fails', async () => {
        await queueTree();
        (getAddressForCoordinates as jest.Mock).mockRejectedValueOnce(new Error('offline again'));

        const body = await confirmAndCaptureUpload();

        expect(body).toMatchObject({ name: 'Arabica 9', lat: 16.4 });
        expect(body).not.toHaveProperty('address');
        expect(await getOutbox()).toEqual([]);
    });

    test('keeps the server saying the leaf photo does not look like a leaf', async () => {
        await queueTree();
        (classifyLeaf as jest.Mock).mockResolvedValue({ variety: 'robusta', confidence: 0.6, plausible_leaf: false });

        await syncOutbox();

        const [entry] = await getOutbox();
        expect(entry).toMatchObject({ suggestion: { variety: 'robusta', looksLikeLeaf: false } });
    });

    test('with no suggestion possible, still asks the farmer rather than guessing', async () => {
        await queueTree();
        (classifyLeaf as jest.Mock).mockRejectedValue(new Error('model not loaded'));

        await syncOutbox();

        const [entry] = await getOutbox();
        expect(entry.status).toBe('awaiting-confirmation');
        expect(entry.kind === 'tree.create' && entry.suggestion).toBeFalsy();
    });

    test("shows on its farm's tree list with no QR code yet", async () => {
        const entry = await queueTree();

        const [tree] = applyPending('/api/farms/3/coffee-trees', [], [entry]) as { id: string; qrCode?: string; syncState: string }[];
        expect(tree).toMatchObject({ id: `local-${entry.id}`, syncState: 'pending' });
        expect(tree.qrCode).toBeUndefined();
        expect(applyPending('/api/farms/4/coffee-trees', [], [entry])).toEqual([]);
    });
});

describe('whose changes', () => {
    test("one account's waiting changes are never shown to or sent for another", async () => {
        await goOffline();
        await saveHarvest(record());

        clearSession();
        setSession({ accessToken: 'a2', refreshToken: 'r2', user: OTHER });
        expect(await getOutbox()).toEqual([]);
        routes['GET /api/harvests'] = () => reply(200, []);
        reportReachable();
        await expect(getJson('/api/harvests')).resolves.toEqual([]);
    });

    test('signing out keeps them for the next time the same person signs in', async () => {
        await goOffline();
        await saveHarvest(record());

        signOut();
        setSession({ accessToken: 'access', refreshToken: 'refresh', user: OWNER });

        expect(await getOutbox()).toHaveLength(1);
    });
});

describe('trees on the phone', () => {
    const TREE_JSON = {
        id: 8, farmId: 3, farm: 'Highland', name: 'Arabica 1', coffeeType: 'arabica', coordinates: [120.6, 16.4],
        datePlanted: '2024-03-01', dateDocumented: '2026-09-25', treeAge: '2 years', qrCode: 'TREE-8',
    };
    const tree = (): CoffeeTree => ({
        ...TREE_JSON, coordinates: [120.6, 16.4], coffeeType: 'arabica',
        datePlanted: new Date(2024, 2, 1), dateDocumented: new Date(2026, 8, 25),
    });

    beforeEach(() => (copyFile as jest.Mock).mockClear());

    test('deleted offline, it leaves the map at once and the deletion uploads later', async () => {
        routes['GET /api/farms/3/coffee-trees'] = () => reply(200, [TREE_JSON]);
        await getCoffeeMarkers('3');
        await goOffline();

        await expect(deleteCoffeeTree(tree())).resolves.toBe('queued');
        await expect(getCoffeeMarkers('3')).resolves.toEqual([]);

        routes['DELETE /api/farms/3/coffee-trees/8'] = () => reply(204);
        reportReachable();
        await syncOutbox();
        expect(requests).toContain('DELETE /api/farms/3/coffee-trees/8');
        expect(await getOutbox()).toEqual([]);
    });

    test('a deletion the server has already carried out counts as done', async () => {
        await goOffline();
        await deleteCoffeeTree(tree());
        routes['DELETE /api/farms/3/coffee-trees/8'] = () => reply(404, { error: 'not_found' });
        reportReachable();

        await syncOutbox();

        expect(await getOutbox()).toEqual([]);
    });

    test('edited offline, retaken photos are kept safe from the camera cache and upload with the edit', async () => {
        await goOffline();

        const result = await saveTreeEdit({ ...tree(), name: 'Renamed' }, { leaf: 'file:///cache/picker-leaf.jpg' });

        expect(result.outcome).toBe('queued');
        expect(copyFile).toHaveBeenCalledWith('file:///cache/picker-leaf.jpg', expect.stringMatching(/^\/documents\/outbox\/.+-leaf\.jpg$/));
        const [entry] = await getOutbox();
        expect(entry).toMatchObject({ kind: 'tree.update', treeId: '8', body: { name: 'Renamed' } });

        let body: Record<string, unknown> = {};
        fetchMock.mockImplementationOnce(async (url: string, init: { method?: string; body?: string } = {}) => {
            body = JSON.parse(init.body ?? '{}');
            requests.push(`${init.method} ${url}`);
            return reply(200, TREE_JSON);
        });
        reportReachable();
        await syncOutbox();

        expect(body).toMatchObject({ name: 'Renamed', leaf_photo_path: '/farms/3/leaf-1.jpg' });
        expect(body).not.toHaveProperty('tree_photo_path'); // not retaken, so not sent
        // Latest edit wins on the server: the edit says when it was made, not when it uploaded
        expect(body.edited_at).toBe(new Date(entry.createdAt).toISOString());
    });

    test('a new tree added offline keeps both photos and waits for its variety to be confirmed', async () => {
        await queueNewTree(
            '3',
            'Highland',
            { name: 'Robusta 2', coffeeType: 'robusta', datePlanted: new Date(2025, 0, 1), coordinates: [120.6, 16.4] },
            { tree: 'file:///cache/t.jpg', leaf: 'file:///cache/l.jpg' },
        );

        expect(copyFile).toHaveBeenCalledTimes(2);
        const [entry] = await getOutbox();
        expect(entry).toMatchObject({ kind: 'tree.create', varietyConfirmed: false, body: { name: 'Robusta 2', type: 'robusta' } });

        const [shown] = await (async () => {
            routes['GET /api/farms/3/coffee-trees'] = () => reply(200, []);
            return getCoffeeMarkers('3');
        })();
        expect(shown).toMatchObject({ name: 'Robusta 2', syncState: 'pending' });
        expect(shown.localLeafPhoto).toMatch(/-leaf\.jpg$/);
    });
});
