import QRCode from 'qrcode';
import { encode as encodeJpeg } from 'jpeg-js';
import UPNG from 'upng-js';
import { decodeQrFromBase64 } from '../src/services/qr/decodeQrImage';
import { parseTreeCode } from '../src/services/qr/treeCode';

// Node's Buffer, which jest provides but the app's React Native typings don't declare
declare const Buffer: any;

/**
 * A real QR code as pixels: the module matrix from `qrcode`, scaled up with the
 * four-module quiet zone the spec asks for. Nothing about the decoder is
 * mocked -- these go through the same jpeg-js / UPNG / jsQR path the phone uses.
 */
function qrPixels(text: string, invert = false) {
    const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' });
    const scale = 8;
    const quiet = 4;
    const size = (modules.size + quiet * 2) * scale;
    const data = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const mx = Math.floor(x / scale) - quiet;
            const my = Math.floor(y / scale) - quiet;
            const dark = mx >= 0 && my >= 0 && mx < modules.size && my < modules.size && modules.get(mx, my) === 1;
            const value = dark !== invert ? 0 : 255;
            const i = (y * size + x) * 4;
            data[i] = data[i + 1] = data[i + 2] = value;
            data[i + 3] = 255;
        }
    }
    return { data, size };
}

const toBase64 = (bytes: ArrayLike<number>) => Buffer.from(bytes as Uint8Array).toString('base64');

function pngOf(text: string, invert = false) {
    const { data, size } = qrPixels(text, invert);
    return toBase64(new Uint8Array(UPNG.encode([data.buffer as ArrayBuffer], size, size, 0)));
}

function jpegOf(text: string, quality = 80) {
    const { data, size } = qrPixels(text);
    return toBase64(encodeJpeg({ data: Buffer.from(data), width: size, height: size }, quality).data);
}

describe('reading a QR code out of a picture', () => {
    test('reads a code saved as a PNG', () => {
        expect(decodeQrFromBase64(pngOf('TREE-42'))).toEqual({ status: 'found', value: 'TREE-42' });
    });

    test('reads a code saved as a JPEG, even a fairly compressed one', () => {
        expect(decodeQrFromBase64(jpegOf('TREE-42', 90))).toEqual({ status: 'found', value: 'TREE-42' });
        expect(decodeQrFromBase64(jpegOf('TREE-1234', 40))).toEqual({ status: 'found', value: 'TREE-1234' });
    });

    test('reads a light-on-dark code too', () => {
        expect(decodeQrFromBase64(pngOf('TREE-7', true))).toEqual({ status: 'found', value: 'TREE-7' });
    });

    test('says so when the picture has no code in it', () => {
        const size = 200;
        const blank = new Uint8Array(size * size * 4).fill(255);
        const png = toBase64(new Uint8Array(UPNG.encode([blank.buffer as ArrayBuffer], size, size, 0)));

        expect(decodeQrFromBase64(png)).toEqual({ status: 'no-code' });
    });

    test('says so when the file is not a format it can read', () => {
        // "GIF89a..." -- neither a PNG nor a JPEG
        expect(decodeQrFromBase64(toBase64(Buffer.from('GIF89a-not-an-image')))).toEqual({ status: 'unsupported' });
    });
});

describe('recognising a BeanChilling tree code', () => {
    test('takes the id out of a tree code', () => {
        expect(parseTreeCode('TREE-42')).toBe('42');
        expect(parseTreeCode(' TREE-7\n')).toBe('7');
    });

    test('rejects any other QR content', () => {
        expect(parseTreeCode('https://example.com')).toBeNull();
        expect(parseTreeCode('TREE-')).toBeNull();
        expect(parseTreeCode('TREE-12a')).toBeNull();
        expect(parseTreeCode('tree-12')).toBeNull();
        expect(parseTreeCode('')).toBeNull();
    });
});
