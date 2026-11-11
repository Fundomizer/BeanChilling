import { parseKg, MIN_HARVEST_KG } from '../src/utils/parseKg';

/** QA 2026-11-09 B4/B5: "0x10" was saved as 16 kg; 0.0001 as 0.00 kg. */
test.each([
    ['12.5', 12.5], ['12,5', 12.5], ['  7  ', 7], ['100000', 100000], ['0.004', 0], ['1.239', 1.24],
])('%p reads as %p', (text, kg) => {
    expect(parseKg(text)).toBe(kg);
});

test.each(['0x10', '1e9', '1.5.5', 'Infinity', '-1', '', '  ', 'abc', '.5', '5.'])('%p is not an amount', (text) => {
    expect(parseKg(text)).toBeNull();
});

test('the smallest amount kept is 0.01', () => {
    expect(MIN_HARVEST_KG).toBe(0.01);
});
