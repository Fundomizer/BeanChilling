import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import TreeDetailsScreen from '../src/screens/farm/TreeDetailsScreen';
import { treeAge } from '../src/utils/treeAge';

const TODAY = new Date(2026, 9, 24);

const mockTree = {
    id: '3',
    name: 'Robusta',
    coffeeType: 'robusta',
    coordinates: [120.39, 16.55],
    datePlanted: new Date(2024, 3, 10),
    treeAge: '1 month',
    qrCode: 'TREE-3',
    farm: 'Kaamulan Estate',
};

jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
    useRoute: () => ({ params: { tree: mockTree } }),
}));
jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));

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

    test("Tree Details shows the age from the date planted, not the server's stale text", () => {
        jest.useFakeTimers().setSystemTime(TODAY);
        let rendered!: ReactTestRenderer.ReactTestRenderer;
        ReactTestRenderer.act(() => {
            rendered = ReactTestRenderer.create(<TreeDetailsScreen />);
        });
        const texts = rendered.root.findAllByType(Text).map((node) => node.props.children);
        const label = texts.indexOf('Tree Age');

        expect(texts[label + 1]).toBe('2 years, 6 months, 14 days');
        jest.useRealTimers();
    });
});
