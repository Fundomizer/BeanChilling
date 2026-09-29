import { getAddressForCoordinates, searchPlaces } from '../src/services/gis/geocoding';

jest.mock('../src/utils/loadEnv', () => ({ MAPTILER_VECTOR_MAP_KEY: 'test-key' }));

/**
 * The payloads below are trimmed from real MapTiler responses for these exact
 * coordinates, so the parsing is tested against the shape the service really
 * returns rather than one invented to match the code.
 */
const BUKIDNON = {
    features: [
        { id: 'a', text: 'Malaybalay', place_name: 'Malaybalay, Philippines', place_type: ['municipality'], center: [125.1305, 8.1550] },
        { id: 'b', text: 'Bukidnon', place_name: 'Bukidnon, Philippines', place_type: ['county'], center: [125.0, 8.0] },
        { id: 'c', text: 'Northern Mindanao', place_name: 'Northern Mindanao, Philippines', place_type: ['region'], center: [124.9, 8.4] },
    ],
};

// Baguio is a city outside any province, so MapTiler sends no county at all
const BAGUIO = {
    features: [
        { id: 'd', text: 'Military Cut-Off', place_name: 'Military Cut-Off, Baguio', place_type: ['place'], center: [120.599, 16.402] },
        { id: 'e', text: 'Baguio', place_name: 'Baguio, Philippines', place_type: ['municipality'], center: [120.593, 16.412] },
        { id: 'f', text: 'Cordillera Administrative Region', place_name: 'CAR, Philippines', place_type: ['region'], center: [121.0, 17.0] },
    ],
};

function respondWith(body: unknown, ok = true) {
    (globalThis as any).fetch = jest.fn(async () => ({ ok, json: async () => body }));
}

afterEach(() => { delete (globalThis as any).fetch });

test('names a rural coordinate the way the farms fixture writes addresses', () => {
    respondWith(BUKIDNON);

    return expect(getAddressForCoordinates([125.0631, 8.1241])).resolves.toBe('Malaybalay, Bukidnon');
});

test('prefers a street-level hit over the municipality, where MapTiler has one', () => {
    respondWith({
        features: [
            { id: 'g', text: 'Kennon Road', place_name: 'Kennon Road, Baguio', place_type: ['street'], center: [120.6, 16.4] },
            { id: 'h', text: 'Baguio', place_name: 'Baguio, Philippines', place_type: ['municipality'], center: [120.593, 16.412] },
            { id: 'i', text: 'Benguet', place_name: 'Benguet, Philippines', place_type: ['county'], center: [120.6, 16.4] },
        ],
    });

    return expect(getAddressForCoordinates([120.6, 16.4])).resolves.toBe('Kennon Road, Benguet');
});

test('falls back to the region for a city that sits outside a province', () => {
    respondWith(BAGUIO);

    return expect(getAddressForCoordinates([120.599, 16.402]))
        .resolves.toBe('Baguio, Cordillera Administrative Region');
});

test('returns null rather than a half address when nothing can be named', async () => {
    respondWith({ features: [] });

    await expect(getAddressForCoordinates([0, 0])).resolves.toBeNull();
});

test('a failed lookup returns null, so it never costs the user their coordinates', async () => {
    respondWith({}, false);

    await expect(getAddressForCoordinates([125.06, 8.12])).resolves.toBeNull();
});

test('sends longitude before latitude, the order MapTiler expects', async () => {
    respondWith(BUKIDNON);
    await getAddressForCoordinates([125.0631, 8.1241]);

    expect((globalThis as any).fetch.mock.calls[0][0]).toContain('/125.0631,8.1241.json');
});

test('search maps each hit to a place the map can jump to', async () => {
    respondWith({
        features: [
            { id: 'p1', text: 'Lantapan', place_name: 'Lantapan, Philippines', place_type: ['municipality'], center: [125.0229, 7.9983] },
        ],
    });

    await expect(searchPlaces('Lantapan')).resolves.toEqual([
        { id: 'p1', name: 'Lantapan, Philippines', coordinates: [125.0229, 7.9983] },
    ]);
});

test('an empty query never reaches the network', async () => {
    respondWith({ features: [] });

    await expect(searchPlaces('   ')).resolves.toEqual([]);
    expect((globalThis as any).fetch).not.toHaveBeenCalled();
});

test('search is limited to the Philippines, where the farms are', async () => {
    respondWith({ features: [] });
    await searchPlaces('Lantapan');

    expect((globalThis as any).fetch.mock.calls[0][0]).toContain('country=ph');
});
