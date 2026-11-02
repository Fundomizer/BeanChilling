import { readFileSync } from 'fs';
import { join } from 'path';
import { decodeQrFromBase64 } from '../src/services/qr/decodeQrImage';
import { parseTreeCode } from '../src/services/qr/treeCode';

/** The three pictures used in the QR acceptance test, as the gallery hands them to the app. */
const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', 'qr', name)).toString('base64');

describe('QR pictures from the gallery', () => {
    test("a tree's tag decodes to its tree id", () => {
        const code = decodeQrFromBase64(fixture('qr-tree37.png'));
        expect(code).toEqual({ status: 'found', value: 'TREE-37' });
        expect(parseTreeCode('TREE-37')).toBe('37');
    });

    test('a tag for a tree id that may not exist still decodes; the lookup decides', () => {
        expect(decodeQrFromBase64(fixture('qr-unknown.png'))).toEqual({ status: 'found', value: 'TREE-999999' });
    });

    test('a QR code that is not a tree tag is found but not accepted as one', () => {
        const code = decodeQrFromBase64(fixture('qr-other.png'));
        expect(code.status).toBe('found');
        expect(parseTreeCode(code.status === 'found' ? code.value : '')).toBeNull();
    });
});
