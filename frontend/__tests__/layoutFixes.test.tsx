import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Modal, StyleSheet, useWindowDimensions } from 'react-native';
import AddTreeSheet from '../src/components/farm/AddTreeSheet';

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

