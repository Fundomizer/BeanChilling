import { sendJson } from '../apiClient';
import { getAccessToken } from '../auth/session';
import { getEffectiveApiBase } from '../apiBaseOverride';

/**
 * Tree and leaf photographs live in Dropbox (thesis 2.4.2): the phone uploads
 * them straight there, and the backend only stores the path.
 *
 * The backend hands a signed-in farm owner a short-lived Dropbox token and the
 * folder that farm's photos belong in (POST /api/farms/<id>/photo-upload-sessions);
 * this file does the upload with it. No Dropbox credential is ever built into
 * the app.
 */

export type PhotoKind = 'tree' | 'leaf'

/**
 * Shared `launchCamera`/`launchImageLibrary` options for every tree/leaf
 * photo the app takes (AddTreeSheet, ScannerScreen). A modern phone camera
 * produces multi-MB, 3000px+ photos by default; `react-native-image-picker`
 * downscales and re-encodes as JPEG on-device before the file ever reaches
 * `uploadTreePhoto()`, so this is what actually bounds upload size and time
 * -- `quality` alone (the previous setting) does nothing about the pixel
 * dimensions. 1600px keeps plenty of detail for a leaf close-up or a tree
 * documentation shot (and the backend's classifier resizes further to its
 * own model input size regardless) while cutting a typical phone photo from
 * several MB down to a few hundred KB -- the gap this is meant to close for
 * the plantation site's likely weaker connection.
 */
export const PHOTO_PICKER_OPTIONS = {
    mediaType: 'photo' as const,
    quality: 0.8 as const,
    maxWidth: 1600,
    maxHeight: 1600,
}

type UploadSession = {
    access_token: string
    expires_in: number
    upload_url: string
    folder: string
}

/** Reuse a session (both photos of one tree) but never one about to expire. */
const REUSE_MARGIN_MS = 60_000

const sessions = new Map<string, { session: Promise<UploadSession>; expiresAt: number }>()

function uploadSession(farmId: string | number): Promise<UploadSession> {
    const key = String(farmId)
    const cached = sessions.get(key)
    if (cached && Date.now() < cached.expiresAt) return cached.session

    // Cached as a promise so the tree and leaf uploads started together share one request.
    const session = sendJson<UploadSession>(`/api/farms/${key}/photo-upload-sessions`, 'POST') as Promise<UploadSession>
    const entry = { session, expiresAt: Date.now() + 5 * 60_000 }
    sessions.set(key, entry)

    session.then(
        (granted) => {
            entry.expiresAt = Date.now() + granted.expires_in * 1000 - REUSE_MARGIN_MS
        },
        () => sessions.delete(key),
    )
    return session
}

/** Forgets any cached upload session, e.g. after Dropbox rejected its token. */
export function forgetUploadSessions(): void {
    sessions.clear()
}

/** The file extension to keep, from the picker's local URI (Dropbox doesn't care, viewers might). */
function extensionOf(localUri: string): string {
    const match = /\.(jpe?g|png|webp|heic)$/i.exec(localUri.split('?')[0])
    return (match ? match[1] : 'jpg').toLowerCase()
}

/**
 * Uploads a photo taken or picked on this phone to the farm's Dropbox folder
 * and returns the path to save with the tree.
 */
export async function uploadTreePhoto(farmId: string | number, localUri: string, kind: PhotoKind): Promise<string> {
    const session = await uploadSession(farmId)
    const photo = await (await fetch(localUri)).blob()
    const path = `${session.folder}/${kind}-${Date.now()}.${extensionOf(localUri)}`

    const response = await fetch(session.upload_url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/octet-stream',
            'Dropbox-API-Arg': JSON.stringify({ path, mode: 'add', autorename: true, mute: true }),
        },
        body: photo,
    })

    if (!response.ok) {
        // Most likely the token expired; get a fresh one on the next attempt.
        forgetUploadSessions()
        throw new Error(`Dropbox upload failed (${response.status})`)
    }

    const stored = (await response.json()) as { path_display?: string }
    return stored.path_display ?? path
}

/**
 * How to display a tree's photograph: the backend checks the viewer may see the
 * tree, then redirects to a temporary Dropbox link. `url` is the relative
 * `treePhotoUrl`/`leafPhotoUrl` the API sends with a tree.
 */
export function photoSource(url?: string | null): { uri: string; headers: { Authorization: string } } | undefined {
    if (!url) return undefined
    return { uri: `${getEffectiveApiBase()}${url}`, headers: { Authorization: `Bearer ${getAccessToken() ?? ''}` } }
}
