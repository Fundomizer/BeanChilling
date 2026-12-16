import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import MapScreen from '../src/screens/farm/MapScreen';

/**
 * Robe (2026-11-11): placing a tree's pin by hand, or adjusting it from the
 * Add tree sheet, must show the new pin on the map. It used to close the
 * placing mode on the first tap and put the sheet straight back over the map,
 * so the farmer never saw where the pin went. Now a tap drops a visible pin
 * (tap again to move it), and only "Use this spot" hands it to the sheet.
 */

const mockFlyTo = jest.fn();
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ setParams: jest.fn(), goBack: jest.fn(), navigate: jest.fn(), addListener: jest.fn(() => jest.fn()) }),
    useRoute: () => ({ params: { farmId: '7' } }),
    useFocusEffect: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('../src/hooks/useRefreshOnFocus', () => ({ useRefreshOnFocus: jest.fn() }));
jest.mock('../src/hooks/useFitFarmOnce', () => ({ useFitFarmOnce: jest.fn(), farmFitPoints: () => undefined }));
jest.mock('../src/hooks/useStreetsOrSatellite', () => ({
    useStreetsOrSatellite: () => ({ mapStyle: 'streets', toggleLabel: 'Satellite', toggle: jest.fn() }),
}));
jest.mock('../src/hooks/useFarm', () => ({
    useFarm: () => ({ data: { id: '7', access: 'owner', coordinates: [120.58, 16.39] } }),
}));
jest.mock('../src/hooks/useResource', () => ({
    useResource: () => ({ data: null, setData: jest.fn(), reload: jest.fn(), error: null }),
}));
jest.mock('../src/services/auth/session', () => ({ ...jest.requireActual('../src/services/auth/session'), isGuest: () => false }));
jest.mock('../src/components/farm/FarmMapFooter', () => 'FarmMapFooter');
jest.mock('../src/components/farm/TreeListSheet', () => 'TreeListSheet');
jest.mock('../src/components/farm/AddTreeSheet', () => 'AddTreeSheet');
jest.mock('../src/components/farm/LocationMarker', () => 'LocationMarker');
jest.mock('../src/components/farm/Map', () => {
    const { forwardRef, useImperativeHandle, createElement } = jest.requireActual('react');
    return forwardRef((props: any, ref: any) => {
        useImperativeHandle(ref, () => ({ flyTo: mockFlyTo }));
        return createElement('Map', props, props.children);
    });
});

function renderScreen() {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => { tree = ReactTestRenderer.create(<MapScreen />); });
    // The map area's size, as Android lays it out on a 412 x 915 phone
    const area = tree.root.find((node) => typeof node.props.onLayout === 'function' && node.findAll((n) => n.type === 'Map').length > 0);
    act(() => area.props.onLayout({ nativeEvent: { layout: { height: 700 } } }));
    return tree;
}

const sheet = (tree: ReactTestRenderer.ReactTestRenderer) => tree.root.findByType('AddTreeSheet' as never);
const map = (tree: ReactTestRenderer.ReactTestRenderer) => tree.root.findByType('Map' as never);
const pins = (tree: ReactTestRenderer.ReactTestRenderer) => tree.root.findAllByType('LocationMarker' as never);
const tapMap = (tree: ReactTestRenderer.ReactTestRenderer, at: [number, number], screenPointY: number) =>
    act(() => map(tree).props.onMapPress({ geometry: { type: 'Point', coordinates: at }, properties: { screenPointY } }));
const pressText = (tree: ReactTestRenderer.ReactTestRenderer, label: string) => {
    const button = tree.root.find((node) => typeof node.props.onPress === 'function'
        && node.findAll((n) => n.props.children === label).length > 0);
    act(() => button.props.onPress());
};

beforeEach(() => mockFlyTo.mockClear());

test('placing a pin by hand shows it on the map before going back to the sheet', () => {
    const tree = renderScreen();
    act(() => sheet(tree).props.onRequestManualPin(null));
    expect(sheet(tree).props.visible).toBe(false);
    expect(pins(tree)).toHaveLength(0);

    tapMap(tree, [120.581, 16.391], 400);
    // Still on the map, with the pin where the tap landed
    expect(sheet(tree).props.visible).toBe(false);
    expect(pins(tree).map((pin) => pin.props.coordinate)).toEqual([[120.581, 16.391]]);

    // A second tap moves it
    tapMap(tree, [120.582, 16.392], 420);
    expect(pins(tree).map((pin) => pin.props.coordinate)).toEqual([[120.582, 16.392]]);

    pressText(tree, 'Use this spot');
    expect(sheet(tree).props.visible).toBe(true);
    expect(sheet(tree).props.manualPin).toEqual([120.582, 16.392]);
    expect(pins(tree)).toHaveLength(0);
});

test('Adjust opens the map on the tree\'s current pin, already shown', () => {
    const tree = renderScreen();
    act(() => sheet(tree).props.onRequestManualPin([120.5, 16.4]));
    expect(mockFlyTo).toHaveBeenCalledWith([120.5, 16.4]);
    expect(pins(tree).map((pin) => pin.props.coordinate)).toEqual([[120.5, 16.4]]);
});

test('a pin tapped under the prompt or near the bottom is brought into view', () => {
    const tree = renderScreen();
    act(() => sheet(tree).props.onRequestManualPin(null));
    tapMap(tree, [120.58, 16.39], 400);
    expect(mockFlyTo).not.toHaveBeenCalled();
    tapMap(tree, [120.58, 16.395], 100);
    expect(mockFlyTo).toHaveBeenLastCalledWith([120.58, 16.395]);
    tapMap(tree, [120.58, 16.385], 680);
    expect(mockFlyTo).toHaveBeenLastCalledWith([120.58, 16.385]);
});

test('Cancel leaves the sheet as it was, with no new pin', () => {
    const tree = renderScreen();
    act(() => sheet(tree).props.onRequestManualPin(null));
    tapMap(tree, [120.581, 16.391], 400);
    pressText(tree, 'Cancel');
    expect(sheet(tree).props.visible).toBe(true);
    expect(sheet(tree).props.manualPin).toBeNull();
    expect(pins(tree)).toHaveLength(0);
});
