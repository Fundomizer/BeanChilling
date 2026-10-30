import { treeAge } from '../src/utils/treeAge';

const TODAY = new Date(2026, 9, 24);

// The redesign took Tree age off the tree page (Figma Pass 5); the
// calculation itself is kept and still checked here.
describe('tree age', () => {
    test('counts years, months and days from the date planted to today', () => {
        expect(treeAge(new Date(2026, 8, 24), TODAY)).toBe('1 month');
        expect(treeAge(new Date(2026, 6, 1), TODAY)).toBe('3 months, 23 days');
        expect(treeAge(new Date(2024, 3, 10), TODAY)).toBe('2 years, 6 months, 14 days');
        expect(treeAge(new Date(2023, 9, 2), TODAY)).toBe('3 years, 22 days');
        expect(treeAge(new Date(2025, 9, 24), TODAY)).toBe('1 year');
        expect(treeAge(new Date(2026, 9, 23), TODAY)).toBe('1 day');
    });

    test('a planting late in the month counts from the end of a shorter month', () => {
        expect(treeAge(new Date(2026, 0, 31), new Date(2026, 1, 27))).toBe('27 days');
        expect(treeAge(new Date(2026, 0, 31), new Date(2026, 1, 28))).toBe('1 month');
        expect(treeAge(new Date(2026, 0, 31), new Date(2026, 2, 1))).toBe('1 month, 1 day');
        expect(treeAge(new Date(2024, 1, 29), new Date(2025, 1, 28))).toBe('1 year');
    });

    test('takes the ISO date the API sends as well as a Date', () => {
        expect(treeAge('2024-04-10', TODAY)).toBe('2 years, 6 months, 14 days');
    });

    test('a tree planted today, or dated in the future, is 0 days old', () => {
        expect(treeAge(new Date(2026, 9, 1), TODAY)).toBe('23 days');
        expect(treeAge(TODAY, TODAY)).toBe('0 days');
        expect(treeAge(new Date(2027, 0, 5), TODAY)).toBe('0 days');
    });

    test('an unreadable date reads as unknown', () => {
        expect(treeAge(new Date('not a date'), TODAY)).toBe('unknown');
    });
});
