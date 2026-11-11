jest.mock('@dr.pogodin/react-native-fs', () => ({}));
import { exportFileName } from '../src/services/farms/exportFarm';

/** QA 2026-11-09 B9: same-minute exports overwrote each other; the stamp was UTC. */
test('local date and time to the second', () => {
    expect(exportFileName('17', 'KF-01', new Date(2026, 10, 10, 11, 27, 5))).toBe('KF-01-beanchilling-20261110-112705.xlsx');
});
test('two exports a second apart get different names', () => {
    const a = exportFileName('17', 'KF-01', new Date(2026, 10, 10, 11, 27, 5));
    const b = exportFileName('17', 'KF-01', new Date(2026, 10, 10, 11, 27, 6));
    expect(a).not.toBe(b);
});
test('a farm without a code uses its id', () => {
    expect(exportFileName('17', undefined, new Date(2026, 0, 2, 3, 4, 5))).toBe('farm-17-beanchilling-20260102-030405.xlsx');
});
