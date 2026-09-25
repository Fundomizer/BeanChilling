import { copyFile, DocumentDirectoryPath, exists, mkdir, unlink } from '@dr.pogodin/react-native-fs';
import type { OutboxEntry } from './outbox';

/**
 * Photos for a change that's waiting to upload.
 *
 * The camera leaves its photo in the image picker's cache folder, which
 * Android may empty whenever it likes -- fine for a photo that's uploaded a
 * moment later, not for one that has to wait until the phone is back online.
 * So a queued photo is copied into the app's own storage first, and deleted
 * once it has been uploaded or the change is discarded.
 */

const FOLDER = `${DocumentDirectoryPath}/outbox`

/** Copies a photo from the camera's cache into the outbox; returns its new path. */
export async function keepPhoto(pickerUri: string, name: string): Promise<string> {
    if (!(await exists(FOLDER))) await mkdir(FOLDER)
    const extension = /\.(jpe?g|png|webp|heic)$/i.exec(pickerUri.split('?')[0])?.[1] ?? 'jpg'
    const path = `${FOLDER}/${name}.${extension.toLowerCase()}`
    await copyFile(pickerUri, path)
    return path
}

/** A kept photo as something Image, fetch and the uploader can read. */
export function fileUri(path: string): string {
    return path.startsWith('file://') ? path : `file://${path}`
}

/** Deletes whatever photos a change kept. Never throws: a stray file is harmless. */
export async function deletePhotoFiles(change: OutboxEntry): Promise<void> {
    if (change.kind !== 'tree.create' && change.kind !== 'tree.update') return
    for (const path of [change.treePhoto, change.leafPhoto]) {
        if (!path) continue
        await unlink(path).catch(() => undefined)
    }
}
