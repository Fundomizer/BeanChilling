import { encode as encodeJpeg } from 'jpeg-js';
import { readFile } from '@dr.pogodin/react-native-fs';
import { checkFoliageBase64, checkPhotoFoliage } from '../src/services/photos/foliageCheck';

// Node's Buffer, which jest provides but the app's React Native typings don't declare
declare const Buffer: any;

/**
 * The on-phone photo check (tree photos never reach the server). It mirrors
 * backend/app/services/photo_sanity_service.py; a one-off comparison on 40
 * real on-site leaf photos and 12 non-leaf images agreed with the server on
 * all 52. These run real JPEGs through the same jpeg-js path the phone uses.
 */

/** A JPEG of `rgb` with some noise, so it isn't a single flat colour. */
function photo(rgb: [number, number, number], width = 320, height = 240): string {
    const data = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        const jitter = ((i * 7919) % 31) - 15;
        data[i * 4] = Math.max(0, Math.min(255, rgb[0] + jitter));
        data[i * 4 + 1] = Math.max(0, Math.min(255, rgb[1] + jitter));
        data[i * 4 + 2] = Math.max(0, Math.min(255, rgb[2] + jitter));
        data[i * 4 + 3] = 255;
    }
    return Buffer.from(encodeJpeg({ data, width, height }, 85).data).toString('base64');
}

test('leafy green reads as foliage', () => {
    expect(checkFoliageBase64(photo([70, 120, 45]))).toMatchObject({ looksLikeFoliage: true });
});

test('an olive, shaded leaf still reads as foliage', () => {
    expect(checkFoliageBase64(photo([95, 100, 50]))).toMatchObject({ looksLikeFoliage: true });
});

test.each([
    ['blue sky', [110, 160, 225]],
    ['skin', [205, 150, 120]],
    ['bare soil', [110, 80, 55]],
] as const)('%s does not', (_label, rgb) => {
    const result = checkFoliageBase64(photo([...rgb] as [number, number, number]));
    expect(result).toMatchObject({ looksLikeFoliage: false });
    expect(result!.vegetationFraction).toBeLessThan(0.12);
});

test('a near-blank frame (white paper, covered lens) is flagged with no fraction', () => {
    expect(checkFoliageBase64(photo([240, 238, 232]))).toEqual({ looksLikeFoliage: false, vegetationFraction: null });
    expect(checkFoliageBase64(photo([8, 8, 8]))).toEqual({ looksLikeFoliage: false, vegetationFraction: null });
});

test('a file that is not a JPEG gets no answer rather than a false warning', () => {
    expect(checkFoliageBase64(Buffer.from('not an image').toString('base64'))).toBeNull();
});

test('checkPhotoFoliage reads the picked file, and gives no answer if it cannot', async () => {
    (readFile as jest.Mock).mockResolvedValueOnce(photo([70, 120, 45]));
    await expect(checkPhotoFoliage('file:///cache/tree.jpg')).resolves.toMatchObject({ looksLikeFoliage: true });
    expect(readFile).toHaveBeenLastCalledWith('/cache/tree.jpg', 'base64');

    (readFile as jest.Mock).mockRejectedValueOnce(new Error('gone'));
    await expect(checkPhotoFoliage('file:///cache/missing.jpg')).resolves.toBeNull();
});
