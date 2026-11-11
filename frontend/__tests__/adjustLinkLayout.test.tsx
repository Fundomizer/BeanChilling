import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { StyleSheet } from 'react-native';
import AddTreeSheet from '../src/components/farm/AddTreeSheet';

/**
 * Robe's Galaxy A36 (2026-11-11): on the Add Coffee Tree sheet, once a
 * location was set, a long place name under the coordinates pushed the
 * "Adjust" link past the right edge of the screen. The text column must take
 * only the room left over (and wrap), and the link must never shrink.
 */

jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('../src/services/photos/capturePhoto', () => ({ takePhoto: jest.fn(), choosePhoto: jest.fn() }));
jest.mock('../src/services/gis/geocoding', () => ({
    getAddressForCoordinates: jest.fn(async () =>
        'Saint Louis University Coffee Plantation, Barangay Bakakeng Central, Baguio City, Benguet, Cordillera Administrative Region'),
}));

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

function linkRow(tree: ReactTestRenderer.ReactTestRenderer, label: string) {
    // The outermost match is the element the sheet renders, with its own style
    const [link] = tree.root.findAll((node) => node.props.accessibilityLabel === label && node.props.onPress);
    let row = link.parent;
    while (row && flat(row.props.style).flexDirection !== 'row') row = row.parent;
    if (!row) throw new Error('link is not in a row');
    return { link, row };
}

test('Adjust stays on screen beside a long place name', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
        tree = ReactTestRenderer.create(
            <AddTreeSheet visible sessionKey={1} manualPin={[120.58, 16.39]}
                onRequestManualPin={jest.fn()} onSave={jest.fn()} onCancel={jest.fn()} />,
        );
    });
    expect(JSON.stringify(tree.toJSON())).toContain('Bakakeng');

    const { link, row } = linkRow(tree, "Adjust the tree's location on the map");
    const textColumn = (row.children as ReactTestRenderer.ReactTestInstance[]).find(
        (child) => typeof child !== 'string' && child !== link && child.findAll((n) => n === link).length === 0,
    )!;
    expect(textColumn.findAll((n) => n.props.children === undefined ? false : String(n.props.children).includes('Bakakeng')).length).toBeGreaterThan(0);
    expect(flat(textColumn.props.style).flex).toBe(1);
    expect(flat(textColumn.props.style).minWidth).toBe(0);
    expect(flat(link.props.style).flexShrink).toBe(0);
    act(() => tree.unmount());
});

test('"Place pin on map" also keeps its full width', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
        tree = ReactTestRenderer.create(
            <AddTreeSheet visible sessionKey={1} manualPin={null}
                onRequestManualPin={jest.fn()} onSave={jest.fn()} onCancel={jest.fn()} />,
        );
    });
    const { link } = linkRow(tree, "Place the tree's pin on the map by hand");
    expect(flat(link.props.style).flexShrink).toBe(0);
    act(() => tree.unmount());
});
