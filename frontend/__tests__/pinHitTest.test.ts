import { PIN_HIT_RADIUS, metersBetween, nearestOnScreen } from '../src/utils/pinHitTest';

describe('which tree pin a tap meant', () => {
    const tap: [number, number] = [200, 400];
    const at = (name: string, x: number, y: number) => ({ item: name, point: [x, y] as [number, number] });

    test('a tap that lands a little off a pin still picks it, up to a finger-width away', () => {
        expect(nearestOnScreen([at('A', 210, 405)], tap, PIN_HIT_RADIUS)).toBe('A');
        expect(nearestOnScreen([at('A', 200 + PIN_HIT_RADIUS, 400)], tap, PIN_HIT_RADIUS)).toBe('A');
    });

    test('a tap further than that picks nothing, so it goes to the map', () => {
        expect(nearestOnScreen([at('A', 200 + PIN_HIT_RADIUS + 1, 400)], tap, PIN_HIT_RADIUS)).toBeNull();
        expect(nearestOnScreen([], tap, PIN_HIT_RADIUS)).toBeNull();
    });

    test('between two close pins, the nearer one wins', () => {
        expect(nearestOnScreen([at('far', 215, 400), at('near', 205, 402)], tap, PIN_HIT_RADIUS)).toBe('near');
        expect(nearestOnScreen([at('near', 205, 402), at('far', 215, 400)], tap, PIN_HIT_RADIUS)).toBe('near');
    });

    test('ground distance between two points', () => {
        // One thousandth of a degree of latitude is about 111 m anywhere
        expect(metersBetween([125.128, 8.158], [125.128, 8.159])).toBeCloseTo(111.2, 0);
        // A degree of longitude shrinks with latitude: ~110 m at 8 degrees north
        expect(metersBetween([125.128, 8.158], [125.129, 8.158])).toBeCloseTo(110.1, 0);
        expect(metersBetween([125.128, 8.158], [125.128, 8.158])).toBe(0);
    });
});
