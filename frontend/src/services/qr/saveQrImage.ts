import { PermissionsAndroid, Platform } from 'react-native';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { CachesDirectoryPath, unlink, writeFile } from '@dr.pogodin/react-native-fs';

/**
 * Saving a tree's QR code into the phone's gallery -- the "Download QR" of
 * thesis Figure 34. The code is drawn as an SVG on screen, so it arrives here
 * as a base64 PNG; CameraRoll can only copy a file, so it goes through the
 * app's cache folder on the way and the temporary file is removed afterwards.
 */

// Its own album, so a farmer can find every saved code in one place rather
// than hunting through the camera's photos.
const ALBUM = 'BeanChilling';

export type SaveQrResult =
    | { status: 'saved' }
    | { status: 'denied' }
    | { status: 'failed'; reason: string };

/**
 * Android 10 and up saves through the media store with no permission at all.
 * Older phones (the app's minSdk is 24, i.e. 7.0) still need the legacy
 * storage permission, which AndroidManifest only declares up to API 28.
 */
async function canWriteToGallery(): Promise<boolean> {
    if (Platform.OS !== 'android' || Number(Platform.Version) >= 29) return true;

    const outcome = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
    return outcome === PermissionsAndroid.RESULTS.GRANTED;
}

/** `pngBase64` is the image with no data-URI prefix; `fileName` has no extension. */
export async function saveQrImage(pngBase64: string, fileName: string): Promise<SaveQrResult> {
    if (!(await canWriteToGallery())) return { status: 'denied' };

    const path = `${CachesDirectoryPath}/${fileName}.png`;
    try {
        await writeFile(path, pngBase64, 'base64');
        await CameraRoll.saveAsset(`file://${path}`, { type: 'photo', album: ALBUM });
        return { status: 'saved' };
    } catch (cause) {
        return { status: 'failed', reason: cause instanceof Error ? cause.message : 'Could not save the image.' };
    } finally {
        // Best effort: a leftover cache file is harmless, and the cache is the
        // system's to clear anyway.
        unlink(path).catch(() => undefined);
    }
}
