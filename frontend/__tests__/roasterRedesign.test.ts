import { farmComposition } from '../src/utils/farmComposition';
import { formatDayMonth, formatLongDate, formatSeasonSpan, timeUntil } from '../src/utils/formatHarvestDate';
import { frameCoordinates } from '../src/utils/mapFraming';
import { treePinLabel } from '../src/utils/treeDisplayId';

describe('roaster redesign helpers', () => {
    it('describes a farm by its trees and variety split', () => {
        expect(farmComposition('128', '84', '44')).toBe('128 trees · 66% Arabica · 34% Robusta');
        expect(farmComposition('1,280', '640', '640')).toBe('1,280 trees · 50% Arabica · 50% Robusta');
        expect(farmComposition('1', '1', '0')).toBe('1 tree · 100% Arabica · 0% Robusta');
        expect(farmComposition('', '', '')).toBe('No trees documented yet');
    });

    it('dates harvests the way the redesign does', () => {
        expect(formatLongDate('2026-05-18')).toBe('May 18, 2026');
        expect(formatDayMonth('2025-05-06')).toBe('May 6');
        expect(formatSeasonSpan('2026-04-20', '2026-05-18')).toBe('Apr 20 – May 18');
        expect(formatSeasonSpan('2026-04-20', '2026-05-18', true)).toBe('Apr 20 – May 18, 2026');
        expect(formatSeasonSpan('2025-05-06', '2025-05-06')).toBe('May 6');
    });

    it('numbers a map pin from the tree display ID', () => {
        expect(treePinLabel({ displayId: 'SCP-01-T001', coffeeType: 'arabica' })).toBe('A1');
        expect(treePinLabel({ displayId: 'SCP-01-R013', coffeeType: 'robusta' })).toBe('R13');
        expect(treePinLabel({ displayId: 'SCP-01-A002', coffeeType: 'arabica' })).toBe('A2');
        expect(treePinLabel({ displayId: null, coffeeType: 'robusta' })).toBe('R');
    });

    it('frames every farm inside the view', () => {
        const view = { width: 400, height: 200 };
        const margin = { x: 0, y: 0 };
        expect(frameCoordinates([], view, margin)).toEqual({ centre: undefined, zoom: 14 });
        expect(frameCoordinates([[120.6, 16.4]], view, margin)).toEqual({ centre: [120.6, 16.4], zoom: 14 });
        // 2 degrees each way: the 200dp height is the tighter fit
        const { centre, zoom } = frameCoordinates([[120, 16], [122, 18]], view, margin);
        expect(centre).toEqual([121, 17]);
        expect(zoom).toBeCloseTo(Math.log2((100 * 360) / 512));
        // Margins leave less room, so the map zooms further out
        expect(frameCoordinates([[120, 16], [122, 18]], view, { x: 0, y: 50 }).zoom).toBeLessThan(zoom);
    });

    it('says how far off the next harvest is, for Home', () => {
        const today = new Date(2026, 9, 30);
        expect(timeUntil('2027-04-20', today)).toBe('in about 6 months');
        expect(timeUntil('2026-11-15', today)).toBe('in about a month');
        expect(timeUntil('2026-10-31', today)).toBe('this month');
        expect(timeUntil('2026-05-01', today)).toBe('');
    });
});
