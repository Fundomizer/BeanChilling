import { readFile } from '@dr.pogodin/react-native-fs';
import { decode as decodeJpeg } from 'jpeg-js';
import { base64ToBytes } from '../../utils/base64ToBytes';

/**
 * A quick check that a photo plausibly shows foliage at all, run on the phone.
 *
 * Tree photos upload straight from the phone to Dropbox (paper 2.4.2) and never
 * pass through the server, so the server's leaf check can't see them; this is
 * the same pixel-statistics heuristic as backend/app/services/
 * photo_sanity_service.py, ported so it runs where the photo is. Keep the two
 * thresholds in step. It is a hint for the farmer, never a reason to refuse a
 * save: a simple colour test will sometimes be wrong.
 */

// Hue/saturation/value on PIL's 0-255 scale, so the numbers match the server's
const VEG_HUE_LOW = 25;
const VEG_HUE_HIGH = 130;
const MIN_VALUE = 20;
const MAX_VALUE = 245;
const MIN_SATURATION = 40;
const GRID = 64;
const MIN_VEGETATION_FRACTION = 0.12;
const MIN_COLORFUL_PIXELS = 200;

export type FoliageCheck = { looksLikeFoliage: boolean; vegetationFraction: number | null };

export const NOT_A_TREE_WARNING = "This doesn't look like a tree. Check it's the right photo, or retake it.";
export const NOT_A_LEAF_WARNING = "This doesn't look like a leaf. Check it's the right photo, or retake it.";

function toHsv(r: number, g: number, b: number): [number, number, number] {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const s = max === 0 ? 0 : (delta / max) * 255;
    if (delta === 0) return [0, s, max];

    let h: number;
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h /= 6;
    if (h < 0) h += 1;
    return [h * 255, s, max];
}

/** Scores RGBA pixels, averaged down to a 64x64 grid first as the server does. */
export function checkFoliagePixels(data: ArrayLike<number>, width: number, height: number): FoliageCheck {
    const colorfulHues: number[] = [];
    for (let gy = 0; gy < GRID; gy++) {
        const y0 = Math.floor((gy * height) / GRID);
        const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * height) / GRID));
        for (let gx = 0; gx < GRID; gx++) {
            const x0 = Math.floor((gx * width) / GRID);
            const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * width) / GRID));
            let r = 0;
            let g = 0;
            let b = 0;
            let n = 0;
            // Every other pixel is plenty for an average, and halves the work
            for (let y = y0; y < y1; y += 2) {
                for (let x = x0; x < x1; x += 2) {
                    const i = (y * width + x) * 4;
                    r += data[i];
                    g += data[i + 1];
                    b += data[i + 2];
                    n++;
                }
            }
            const [h, s, v] = toHsv(r / n, g / n, b / n);
            if (v > MIN_VALUE && v < MAX_VALUE && s > MIN_SATURATION) colorfulHues.push(h);
        }
    }

    if (colorfulHues.length < MIN_COLORFUL_PIXELS) {
        return { looksLikeFoliage: false, vegetationFraction: null };
    }
    const vegetation = colorfulHues.filter((h) => h >= VEG_HUE_LOW && h <= VEG_HUE_HIGH).length;
    const fraction = vegetation / colorfulHues.length;
    return {
        looksLikeFoliage: fraction >= MIN_VEGETATION_FRACTION,
        vegetationFraction: Math.round(fraction * 1000) / 1000,
    };
}

/** Checks a JPEG given as base64. Null when it isn't a JPEG this can read. */
export function checkFoliageBase64(base64: string): FoliageCheck | null {
    const bytes = base64ToBytes(base64);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    const jpeg = decodeJpeg(bytes, { useTArray: true, formatAsRGBA: true });
    return checkFoliagePixels(jpeg.data, jpeg.width, jpeg.height);
}

/**
 * Checks a photo the picker returned (a file:// uri). Null if it couldn't be
 * read or decoded -- no answer is shown then, rather than a false warning.
 */
export async function checkPhotoFoliage(uri: string): Promise<FoliageCheck | null> {
    try {
        const base64 = await readFile(uri.replace(/^file:\/\//, ''), 'base64');
        // Decoding runs on the JS thread; yield first so the new photo is drawn
        await new Promise((resolve) => setTimeout(resolve, 0));
        return checkFoliageBase64(base64);
    } catch {
        return null;
    }
}
