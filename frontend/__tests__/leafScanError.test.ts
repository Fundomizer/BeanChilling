import { leafScanError } from '../src/hooks/useLeafScanner';
import { ApiError } from '../src/services/apiClient';

/** QA C-list: a 503 (no leaf model on the server) was reported as a connection problem. */
test('503 says the leaf check is unavailable', () => {
    expect(leafScanError(new ApiError('x', 503))).toBe("Leaf check isn't available right now.");
});
test('anything else keeps the connection hint', () => {
    expect(leafScanError(new TypeError('Network request failed'))).toMatch(/connection/);
});
