import { forgetUploadSessions, photoSource, uploadTreePhoto } from '../src/services/photos/photoStorage';
import { clearSession, setSession } from '../src/services/auth/session';

jest.mock('../src/utils/loadEnv', () => ({ API_BASE: 'http://api.test' }));
jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { setItem: jest.fn(), getItem: jest.fn(), removeItem: jest.fn() },
}));

const USER = { user_id: 1, type: 'farm_owner' } as never;
const SESSION = {
    access_token: 'short-lived',
    expires_in: 14100,
    upload_url: 'https://content.dropboxapi.com/2/files/upload',
    folder: '/farms/7',
};

const fetchMock = jest.fn();

function json(status: number, body: unknown) {
    return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

const PHOTO_BLOB = { size: 1234 };
const localFile = { ok: true, status: 200, blob: async () => PHOTO_BLOB };

beforeEach(() => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    forgetUploadSessions();
    clearSession();
    setSession({ accessToken: 'my-jwt', refreshToken: 'r', user: USER });
});

test('uploads straight to Dropbox with the short-lived token and returns the stored path', async () => {
    fetchMock
        .mockResolvedValueOnce(json(200, SESSION)) // our backend: upload session
        .mockResolvedValueOnce(localFile) // read the picked photo
        .mockResolvedValueOnce(json(200, { path_display: '/farms/7/leaf-123.jpg' })); // Dropbox

    const path = await uploadTreePhoto(7, 'file:///cache/photo.jpg', 'leaf');

    expect(path).toBe('/farms/7/leaf-123.jpg');
    const [sessionUrl, sessionInit] = fetchMock.mock.calls[0];
    expect(sessionUrl).toBe('http://api.test/api/farms/7/photo-upload-sessions');
    expect(sessionInit.headers.Authorization).toBe('Bearer my-jwt'); // our API gets our token...

    const [uploadUrl, uploadInit] = fetchMock.mock.calls[2];
    expect(uploadUrl).toBe(SESSION.upload_url);
    expect(uploadInit.headers.Authorization).toBe('Bearer short-lived'); // ...Dropbox only ever sees theirs
    expect(uploadInit.body).toBe(PHOTO_BLOB);
    const arg = JSON.parse(uploadInit.headers['Dropbox-API-Arg']);
    expect(arg.path).toMatch(/^\/farms\/7\/leaf-\d+\.jpg$/);
    expect(arg.mode).toBe('add');
});

test('the tree and leaf photos of one tree share a single upload session', async () => {
    fetchMock.mockImplementation(async (url: string) => {
        if (url.includes('photo-upload-sessions')) return json(200, SESSION);
        if (url === SESSION.upload_url) return json(200, { path_display: '/farms/7/x.jpg' });
        return localFile;
    });

    await Promise.all([
        uploadTreePhoto(7, 'file:///a.jpg', 'tree'),
        uploadTreePhoto(7, 'file:///b.jpg', 'leaf'),
    ]);

    const sessionRequests = fetchMock.mock.calls.filter(([url]) => String(url).includes('photo-upload-sessions'));
    expect(sessionRequests).toHaveLength(1);
});

test('keeps the picked photo\'s file type in the Dropbox file name', async () => {
    fetchMock.mockImplementation(async (url: string) => {
        if (url.includes('photo-upload-sessions')) return json(200, SESSION);
        if (url === SESSION.upload_url) return json(200, {});
        return localFile;
    });

    await uploadTreePhoto(7, 'content://media/picker/1/IMG_0001.PNG?x=1', 'tree');

    const arg = JSON.parse(fetchMock.mock.calls[2][1].headers['Dropbox-API-Arg']);
    expect(arg.path).toMatch(/\.png$/);
});

test('a rejected upload throws and the next attempt asks for a fresh session', async () => {
    fetchMock
        .mockResolvedValueOnce(json(200, SESSION))
        .mockResolvedValueOnce(localFile)
        .mockResolvedValueOnce(json(401, { error: 'expired_access_token' }));

    await expect(uploadTreePhoto(7, 'file:///a.jpg', 'tree')).rejects.toThrow('Dropbox upload failed (401)');

    fetchMock
        .mockResolvedValueOnce(json(200, SESSION))
        .mockResolvedValueOnce(localFile)
        .mockResolvedValueOnce(json(200, { path_display: '/farms/7/ok.jpg' }));
    await uploadTreePhoto(7, 'file:///a.jpg', 'tree');

    const sessionRequests = fetchMock.mock.calls.filter(([url]) => String(url).includes('photo-upload-sessions'));
    expect(sessionRequests).toHaveLength(2);
});

test('a server without Dropbox configured surfaces as a 503 ApiError, and is not cached', async () => {
    fetchMock.mockResolvedValueOnce(json(503, { error: 'photo_storage_not_configured' }));

    const failure = await uploadTreePhoto(7, 'file:///a.jpg', 'tree').catch((e) => e);
    expect(failure.status).toBe(503);
    expect(failure.body).toEqual({ error: 'photo_storage_not_configured' });

    fetchMock
        .mockResolvedValueOnce(json(200, SESSION))
        .mockResolvedValueOnce(localFile)
        .mockResolvedValueOnce(json(200, { path_display: '/farms/7/ok.jpg' }));
    await expect(uploadTreePhoto(7, 'file:///a.jpg', 'tree')).resolves.toBe('/farms/7/ok.jpg');
});

test('a tree photo is displayed through the API with the user\'s token, never a Dropbox link', () => {
    expect(photoSource('/api/coffee-trees/3/photos/tree')).toEqual({
        uri: 'http://api.test/api/coffee-trees/3/photos/tree',
        headers: { Authorization: 'Bearer my-jwt' },
    });
    expect(photoSource(null)).toBeUndefined();
    expect(photoSource(undefined)).toBeUndefined();
});
