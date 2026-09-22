import { fromIsoDate, toIsoDate } from '../src/utils/isoDate';

test('names the calendar day on the device, even just after local midnight', () => {
    // 00:30 local on the 21st -- toISOString() would say the 20th anywhere east of UTC
    expect(toIsoDate(new Date(2026, 8, 21, 0, 30))).toBe('2026-09-21');
    expect(toIsoDate(new Date(2026, 8, 21, 23, 59))).toBe('2026-09-21');
});

test('pads single-digit months and days', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
});

test('round-trips through fromIsoDate without shifting the day', () => {
    expect(toIsoDate(fromIsoDate('2026-09-21'))).toBe('2026-09-21');
    expect(toIsoDate(fromIsoDate('2026-01-01'))).toBe('2026-01-01');
    expect(toIsoDate(fromIsoDate('2026-12-31'))).toBe('2026-12-31');
});

test('fromIsoDate gives local midnight on that day', () => {
    const date = fromIsoDate('2026-09-21');

    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 8, 21, 0]);
});
