import jsQR from 'jsqr';
import { decode as decodeJpeg } from 'jpeg-js';
import UPNG from 'upng-js';
import { launchImageLibrary } from 'react-native-image-picker';

/**
 * Reading a QR code out of a picture already on the phone -- the "upload a QR
 * code image from a photo" half of thesis Figure 34, alongside the live camera.
 *
 * The camera library only decodes live frames, so a still image is decoded
 * here in plain JavaScript (no native module to link): the picker hands back
 * the file as base64, jpeg-js / UPNG turn it into pixels, and jsQR finds the
 * code in them. A screenshot or a saved code is a PNG; a photo of a printed
 * label is a JPEG -- those two cover what a phone gallery normally holds.
 */

// Downscaling in the picker keeps the pixel count (and so the JS decode time)
// bounded. A code that fills a decent part of the frame survives it fine.
const PICKER_OPTIONS = {
    mediaType: 'photo',
    includeBase64: true,
    maxWidth: 1200,
    maxHeight: 1200,
    quality: 1,
} as const;

export type QrImageResult =
    | { status: 'found'; value: string }
    | { status: 'no-code' }
    | { status: 'unsupported' }
    | { status: 'cancelled' }
    | { status: 'failed'; reason: string };

function base64ToBytes(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
const isJpeg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8;

type Pixels = { data: Uint8ClampedArray; width: number; height: number };

function toPixels(bytes: Uint8Array): Pixels | null {
    if (isPng(bytes)) {
        // Slice to an ArrayBuffer of exactly this file: `bytes` may be a view
        // onto a larger buffer, and UPNG reads the whole buffer it's given.
        const png = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
        const [frame] = UPNG.toRGBA8(png);
        return { data: new Uint8ClampedArray(frame), width: png.width, height: png.height };
    }
    if (isJpeg(bytes)) {
        // useTArray: plain typed arrays, so nothing here depends on Node's Buffer.
        const jpeg = decodeJpeg(bytes, { useTArray: true, formatAsRGBA: true });
        return { data: new Uint8ClampedArray(jpeg.data), width: jpeg.width, height: jpeg.height };
    }
    return null;
}

/**
 * Finds a QR code in an image's bytes (base64, no data-URI prefix) and returns
 * what it says. Pure -- no picker involved -- so it can be tested directly.
 */
export function decodeQrFromBase64(base64: string): QrImageResult {
    const pixels = toPixels(base64ToBytes(base64));
    if (!pixels) return { status: 'unsupported' };

    // A code saved with a light-on-dark palette, or a photographed one lit
    // oddly, still reads if the inverse is tried too.
    const code = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'attemptBoth' });
    return code ? { status: 'found', value: code.data } : { status: 'no-code' };
}

/** Opens the gallery and reads the QR code out of whichever picture is chosen. */
export async function chooseQrImage(): Promise<QrImageResult> {
    const response = await launchImageLibrary(PICKER_OPTIONS);
    if (response.didCancel) return { status: 'cancelled' };
    if (response.errorCode) {
        return { status: 'failed', reason: response.errorMessage || 'Could not open the gallery.' };
    }

    const base64 = response.assets?.[0]?.base64;
    if (!base64) return { status: 'failed', reason: 'Could not read that picture.' };

    try {
        return decodeQrFromBase64(base64);
    } catch {
        // A corrupt or truncated file makes the decoders throw; from the user's
        // side that's the same as a picture with no readable code in it.
        return { status: 'unsupported' };
    }
}
