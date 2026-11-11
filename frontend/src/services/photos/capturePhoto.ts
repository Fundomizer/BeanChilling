import { PermissionsAndroid, Platform } from 'react-native';
import { ImagePickerResponse, launchImageLibrary } from 'react-native-image-picker';
import ImageResizer from '@bam.tech/react-native-image-resizer';

/**
 * Taking a photo with the in-app camera, or choosing one from the gallery.
 *
 * The camera opens inside the app (CameraHost, mounted in App.tsx) rather than
 * handing off to the phone's camera app. It shows only a black preview without
 * android.permission.CAMERA, so takePhoto() asks for it before opening.
 *
 * Every call site (the Add Coffee Tree sheet, the tree form and the Scanner)
 * goes through here so the request and the refusal wording only exist once.
 */

// maxWidth/maxHeight cut a typical multi-MB photo down to a few hundred KB
// before it ever reaches Dropbox -- quality alone doesn't touch pixel
// dimensions (see photoStorage.ts's uploadTreePhoto()). The gallery picker
// applies them itself; react-native-camera-kit has no output size option, so
// in-app camera shots go through shrinkCameraPhoto() instead.
const MAX_PHOTO_SIDE = 1600;
const PHOTO_QUALITY = 0.8;
// One photo per pick: without selectionLimit Android opened a multi-select picker with an extra Done tap (QA 2026-11-09, U10)
const PICKER_OPTIONS = { mediaType: 'photo', quality: PHOTO_QUALITY, maxWidth: MAX_PHOTO_SIDE, maxHeight: MAX_PHOTO_SIDE, selectionLimit: 1 } as const;

const PERMISSION_DENIED = 'Camera access is needed to take a photo.';
const PERMISSION_BLOCKED =
    'Camera access is turned off. Turn it on in Settings > Apps > BeanChilling > Permissions.';
const CAMERA_FAILED = "Couldn't open the camera.";
const GALLERY_FAILED = "Couldn't open the gallery.";

export type PhotoResult =
    | { status: 'taken'; uri: string }
    | { status: 'cancelled' }
    | { status: 'failed'; reason: string };

type CameraHost = (resolve: (result: PhotoResult) => void) => void;

let cameraHost: CameraHost | null = null;

/** Called by CameraHost on mount (and with null on unmount). */
export function registerCameraHost(host: CameraHost | null) {
    cameraHost = host;
}

/**
 * Keeps the two refusals apart: a plain denial can be asked about again next
 * time, "never ask again" can only be undone in Settings, so they don't
 * deserve the same sentence. iOS has no equivalent step -- there the system
 * asks on its own when the camera opens.
 */
async function requestCamera(): Promise<'granted' | 'denied' | 'blocked'> {
    if (Platform.OS !== 'android') return 'granted';

    const outcome = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
        title: 'Use the camera?',
        message: 'BeanChilling needs the camera to photograph trees and their leaves.',
        buttonPositive: 'Allow',
        buttonNegative: 'Not now',
    });

    if (outcome === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
    return outcome === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'denied';
}

/**
 * The picker reports a cancel and a failure the same way -- with no asset --
 * so `errorCode` is what tells them apart. Backing out is not a problem worth
 * a message; anything else is.
 */
function toResult(response: ImagePickerResponse, failed: string): PhotoResult {
    if (response.didCancel) return { status: 'cancelled' };
    if (response.errorCode) return { status: 'failed', reason: response.errorMessage || failed };

    const uri = response.assets?.[0]?.uri;
    return uri ? { status: 'taken', uri } : { status: 'failed', reason: failed };
}

export type CameraAccess = { status: 'granted' } | { status: 'denied' | 'blocked'; reason: string };

/** Asks for the camera if needed; 'blocked' means only Settings can turn it back on. */
export async function requestCameraAccess(): Promise<CameraAccess> {
    const permission = await requestCamera();
    if (permission === 'blocked') return { status: 'blocked', reason: PERMISSION_BLOCKED };
    if (permission === 'denied') return { status: 'denied', reason: PERMISSION_DENIED };
    return { status: 'granted' };
}

/** Checks without asking, so it never opens the system permission screen. */
export async function hasCameraPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
}

/** Asks for the camera if it doesn't have it yet, then opens the in-app camera. */
export async function takePhoto(): Promise<PhotoResult> {
    const access = await requestCameraAccess();
    if (access.status !== 'granted') return { status: 'failed', reason: access.reason };

    const host = cameraHost;
    if (!host) return { status: 'failed', reason: CAMERA_FAILED };
    return new Promise((resolve) => host(resolve));
}

/**
 * Scales an in-app camera shot down to the same size and quality as a gallery
 * pick. The resizer also turns the pixels upright from the camera's EXIF
 * orientation, so the smaller copy doesn't depend on viewers reading the tag.
 * If it fails, the full-size original is kept rather than losing the photo.
 */
export async function shrinkCameraPhoto(uri: string): Promise<string> {
    try {
        const resized = await ImageResizer.createResizedImage(
            uri, MAX_PHOTO_SIDE, MAX_PHOTO_SIDE, 'JPEG', PHOTO_QUALITY * 100, 0, undefined, false,
            { mode: 'contain', onlyScaleDown: true },
        );
        return resized.uri;
    } catch {
        return uri;
    }
}

/** The gallery needs no permission of its own -- the picker runs out of process. */
export async function choosePhoto(): Promise<PhotoResult> {
    return toResult(await launchImageLibrary(PICKER_OPTIONS), GALLERY_FAILED);
}
