import { PermissionsAndroid, Platform } from 'react-native';
import { ImagePickerResponse, launchCamera, launchImageLibrary } from 'react-native-image-picker';

/**
 * Taking a photo with the camera, or choosing one from the gallery.
 *
 * AndroidManifest declares android.permission.CAMERA, and that declaration is
 * exactly what makes asking for it compulsory: react-native-image-picker
 * checks the permission itself when the manifest asks for one, and returns
 * without opening anything if it hasn't been granted. Nothing requested it, so
 * "Take Photo" did nothing at all on a fresh install -- no camera, no error.
 *
 * Both call sites (the Add Coffee Tree sheet and the Scanner) go through here
 * so the request and the refusal wording only exist once.
 */

// maxWidth/maxHeight cut a typical multi-MB phone photo down to a few
// hundred KB before it ever reaches Dropbox -- quality alone doesn't touch
// pixel dimensions (see photoStorage.ts's uploadTreePhoto()).
const PICKER_OPTIONS = { mediaType: 'photo', quality: 0.8, maxWidth: 1600, maxHeight: 1600 } as const;

const PERMISSION_DENIED = 'Camera access is needed to take a photo.';
const PERMISSION_BLOCKED =
    'Camera access is turned off. Turn it on in Settings > Apps > BeanChilling > Permissions.';
const CAMERA_FAILED = 'Could not open the camera.';
const GALLERY_FAILED = 'Could not open the gallery.';

export type PhotoResult =
    | { status: 'taken'; uri: string }
    | { status: 'cancelled' }
    | { status: 'failed'; reason: string };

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

/** Asks for the camera if it doesn't have it yet, then opens it. */
export async function takePhoto(): Promise<PhotoResult> {
    const permission = await requestCamera();
    if (permission === 'blocked') return { status: 'failed', reason: PERMISSION_BLOCKED };
    if (permission === 'denied') return { status: 'failed', reason: PERMISSION_DENIED };

    return toResult(await launchCamera(PICKER_OPTIONS), CAMERA_FAILED);
}

/** The gallery needs no permission of its own -- the picker runs out of process. */
export async function choosePhoto(): Promise<PhotoResult> {
    return toResult(await launchImageLibrary(PICKER_OPTIONS), GALLERY_FAILED);
}
