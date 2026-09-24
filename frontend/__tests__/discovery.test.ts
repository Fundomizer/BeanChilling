import { discoverApiBase } from '../src/services/discovery';

jest.mock('../src/utils/loadEnv', () => ({ TUNNEL_DISCOVERY: 'https://gist.githubusercontent.test/raw/tunnel.json' }));

function reply(status: number, body: unknown = {}) {
    return { ok: status >= 200 && status < 300, status, json: async () => body };
}

const fetchMock = jest.fn();

beforeEach(() => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
});

test('returns the published address', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, { api_base: 'https://fresh.trycloudflare.com' }));

    await expect(discoverApiBase()).resolves.toBe('https://fresh.trycloudflare.com');
});

test('cache-busts the request so a stale CDN copy is not trusted forever', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, { api_base: 'https://fresh.trycloudflare.com' }));

    await discoverApiBase();

    expect(fetchMock.mock.calls[0][0]).toMatch(/^https:\/\/gist\.githubusercontent\.test\/raw\/tunnel\.json\?t=\d+$/);
});

test('rejects a value that is not a real https address', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, { api_base: 'not-a-url' }));

    await expect(discoverApiBase()).resolves.toBeNull();
});

test('a missing api_base is null, not a crash', async () => {
    fetchMock.mockResolvedValueOnce(reply(200, {}));

    await expect(discoverApiBase()).resolves.toBeNull();
});

test('an HTTP error from the Gist is null, not a throw', async () => {
    fetchMock.mockResolvedValueOnce(reply(404));

    await expect(discoverApiBase()).resolves.toBeNull();
});

test('a network failure is null, not a throw', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Network request failed'));

    await expect(discoverApiBase()).resolves.toBeNull();
});
