import { metresPerPoint, scaleBarFor } from '../src/utils/mapScale';

// MapLibre styles are built on 512px tiles, so the world is 512 * 2^zoom
// points across. At the equator and zoom 16 that works out near 1.19 m/point,
// which is the number every expectation below is anchored to.
const MAX_WIDTH = 90;

test('ground covered per point halves with each zoom level', () => {
    const atZoom16 = metresPerPoint(0, 16);
    const atZoom17 = metresPerPoint(0, 17);

    expect(atZoom16).toBeCloseTo(1.194, 3);
    expect(atZoom17).toBeCloseTo(atZoom16 / 2, 6);
});

test('the same zoom covers less ground away from the equator', () => {
    // cos(60 degrees) is exactly 0.5, so a degree of longitude is half as wide
    expect(metresPerPoint(60, 16)).toBeCloseTo(metresPerPoint(0, 16) / 2, 6);
});

test('picks the widest round distance that still fits the bar', () => {
    // 90 points at zoom 16 is about 107 m, so 100 fits and 200 does not
    expect(scaleBarFor(0, 16, MAX_WIDTH)).toEqual({ label: '100m', width: 84 });
});

test('steps down as the user zooms in, matching what the picker shows', () => {
    // Two taps of the zoom button quarters the ground covered: 100m -> 20m
    expect(scaleBarFor(0, 18, MAX_WIDTH).label).toBe('20m');
});

test('switches to kilometres once the distance passes 1000 m', () => {
    expect(scaleBarFor(0, 11, MAX_WIDTH).label).toBe('2km');
});

test('falls back to the smallest step rather than returning nothing', () => {
    // Zoomed far past any sane level, even 10 m overflows the bar. A bar that
    // is slightly too long still tells the user the scale; no bar tells them
    // nothing.
    const bar = scaleBarFor(0, 24, MAX_WIDTH);

    expect(bar.label).toBe('10m');
    expect(bar.width).toBeGreaterThan(0);
});

test('the drawn width matches the distance it claims', () => {
    const zoom = 15;
    const bar = scaleBarFor(0, zoom, MAX_WIDTH);
    const claimed = Number(bar.label.replace(/[^0-9.]/g, '')) * (bar.label.endsWith('km') ? 1000 : 1);

    expect(bar.width).toBe(Math.round(claimed / metresPerPoint(0, zoom)));
    expect(bar.width).toBeLessThanOrEqual(MAX_WIDTH);
});
