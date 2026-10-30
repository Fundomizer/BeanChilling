import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { FAB } from 'react-native-paper';
import AddTreeSheet from '../src/components/farm/AddTreeSheet';
import MapFabMenu from '../src/components/farm/MapFabMenu';
import ListScreen from '../src/components/common/ListScreen';
import { formControlStyles } from '../src/styles/common/formControlStyle';
import { listScreenStyles } from '../src/styles/common/listScreenStyle';

/**
 * Layout problems found by testers on small phones: the Harvesting "Records" /
 * "Filter" heading pressed against the screen edges, the Quantity row pushing
 * its Unit dropdown off the screen, and the Add Coffee Tree sheet reaching up
 * under the status bar -- and the map menu's labels, which had no backing and
 * blended into the map.
 */

let mockStatusBarHeight = 24;
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: mockStatusBarHeight, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('../src/services/photos/capturePhoto', () => ({
    takePhoto: jest.fn(),
    choosePhoto: jest.fn(),
}));

function flat(style: unknown) {
    return StyleSheet.flatten(style as never) ?? {}
}

describe('the Add Coffee Tree sheet stays below the status bar', () => {
    function sheetMaxHeight(): number {
        let tree!: ReactTestRenderer.ReactTestRenderer
        ReactTestRenderer.act(() => {
            tree = ReactTestRenderer.create(
                <AddTreeSheet visible sessionKey={1} manualPin={null} onRequestManualPin={jest.fn()} onSave={jest.fn()} onCancel={jest.fn()} />,
            )
        })
        const modal = tree.root.findByType(Modal)
        // The sheet is the backdrop's second child: the dismiss area comes first
        const backdrop = modal.findAll((node) => flat(node.props.style).justifyContent === 'flex-end')[0]
        const sheet = backdrop.findAll((node) => flat(node.props.style).borderTopLeftRadius !== undefined)[0]
        return flat(sheet.props.style).maxHeight as number
    }

    function windowHeight(): number {
        let height = 0
        function Probe() {
            height = useWindowDimensions().height
            return null
        }
        ReactTestRenderer.act(() => { ReactTestRenderer.create(<Probe />) })
        return height
    }

    test('an ordinary status bar leaves the usual 92% cap', () => {
        mockStatusBarHeight = 24
        expect(sheetMaxHeight()).toBeCloseTo(windowHeight() * 0.92)
    })

    test('a tall status bar or cutout pulls the top of the sheet down with it', () => {
        mockStatusBarHeight = 120
        expect(sheetMaxHeight()).toBeCloseTo(windowHeight() - 120 - 24)
    })
})

describe('a control sharing a row does not demand the whole row', () => {
    // The base input and dropdown styles set minWidth 100%, which is right in a
    // column and pushes the neighbour off the screen in a row.
    test.each(['grow', 'splitMain', 'splitUnit'] as const)('%s drops the full-width minimum', (name) => {
        expect(formControlStyles[name]).toMatchObject({ minWidth: 0 })
    })
})

describe('a list heading over full-bleed rows gets the screen gutter', () => {
    function renderList(contentInset: 'bleed' | 'inset') {
        let tree!: ReactTestRenderer.ReactTestRenderer
        ReactTestRenderer.act(() => {
            tree = ReactTestRenderer.create(
                <ListScreen<string>
                    title="Harvesting"
                    contentInset={contentInset}
                    header={<Text>Records</Text>}
                    items={['a']}
                    loading={false}
                    keyExtractor={(item) => item}
                    renderItem={(item) => <Text>{item}</Text>}
                />,
            )
        })
        return tree
    }

    // The nearest View around the heading text is what ListScreen wrapped it in
    function headerWrapperStyle(tree: ReactTestRenderer.ReactTestRenderer) {
        let node = tree.root.findByProps({ children: 'Records' }).parent
        while (node && node.type !== View) node = node.parent
        return flat(node?.props.style)
    }

    test('bleed rows: the heading is padded in from both edges', () => {
        expect(headerWrapperStyle(renderList('bleed')).paddingHorizontal).toBe(listScreenStyles.header.paddingHorizontal)
    })

    test('inset rows already pad the list, so the heading is not padded twice', () => {
        expect(headerWrapperStyle(renderList('inset')).paddingHorizontal).toBeUndefined()
    })
})

describe('the map menu labels have a fill of their own', () => {
    // Paper's label card is transparent in this theme, so a label without a
    // fill is bare text on the map's roads and buildings.
    test('every action gives its label container a solid background', () => {
        let tree!: ReactTestRenderer.ReactTestRenderer
        ReactTestRenderer.act(() => {
            tree = ReactTestRenderer.create(
                <MapFabMenu onScanQr={jest.fn()} onManualGeotag={jest.fn()} onScanLeaf={jest.fn()} />,
            )
        })
        const actions = tree.root.findByType(FAB.Group).props.actions as { label: string; containerStyle?: unknown }[]

        expect(actions.map((action) => action.label)).toEqual(['Add Coffee Tree', 'Scan Leaf', 'Edit Boundary', 'Scan QR Code'])
        for (const action of actions) {
            expect(flat(action.containerStyle).backgroundColor).toBeTruthy()
        }
    })
})
