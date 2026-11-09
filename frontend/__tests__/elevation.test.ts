import { getElevationForCoordinates } from '../src/services/gis/elevation';

function respondWith(body: unknown, ok = true) {
    (globalThis as any).fetch = jest.fn(async () => ({ ok, json: async () => body }));
}

afterEach(() => { delete (globalThis as any).fetch });

test('asks for the point as latitude and longitude, in that order', async () => {
    respondWith({ elevation: [1438.4] });

    await getElevationForCoordinates([120.593, 16.412]);

    const url = (globalThis as any).fetch.mock.calls[0][0] as string;
    expect(url).toContain('latitude=16.412');
    expect(url).toContain('longitude=120.593');
});

test('rounds the height to whole metres', () => {
    respondWith({ elevation: [1438.6] });

    return expect(getElevationForCoordinates([120.593, 16.412])).resolves.toBe(1439);
});

test('gives nothing for the sea or a missing height, so the owner can type one', async () => {
    respondWith({ elevation: [0] });
    await expect(getElevationForCoordinates([121, 14])).resolves.toBeNull();

    respondWith({});
    await expect(getElevationForCoordinates([121, 14])).resolves.toBeNull();
});

test('gives nothing when the service fails', () => {
    respondWith({}, false);

    return expect(getElevationForCoordinates([121, 14])).resolves.toBeNull();
});
