import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Button } from 'react-native-paper';
import GetLocation from 'react-native-get-location';
import AddTreeSheet from '../src/components/farm/AddTreeSheet';
import { takePhoto } from '../src/services/photos/capturePhoto';
import { getAddressForCoordinates } from '../src/services/gis/geocoding';

/**
 * The adviser's guidance (2026-09-29): a tree's location should come from a
 * real GPS fix taken at the moment its photo is captured, not a pin the
 * farmer eyeballs onto the map -- accurate, and works offline (it's the
 * phone's own GPS chip, not a network lookup). This covers that sourcing
 * logic: the happy path, the fallback when a fix can't be had, the manual
 * pin round trip, and that a fresh session resets it all.
 */

jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('../src/services/photos/capturePhoto', () => ({
    takePhoto: jest.fn(async () => ({ status: 'taken', uri: 'file:///tree.jpg' })),
    choosePhoto: jest.fn(async () => ({ status: 'taken', uri: 'file:///tree.jpg' })),
}));
jest.mock('../src/services/gis/geocoding', () => ({ getAddressForCoordinates: jest.fn(async () => null) }));
jest.mock('../src/services/scanner/classifyLeaf', () => ({
    classifyLeaf: jest.fn(async () => ({ variety: 'arabica', confidence: 0.8 })),
}));
// Overrides jest.native-mocks.js's global isLocationError (always false)
// so a rejection with a real error code exercises AddTreeSheet's actual
// per-code messages, not just its unknown-error fallback.
jest.mock('react-native-get-location', () => ({
    __esModule: true,
    default: { getCurrentPosition: jest.fn() },
    isLocationError: (reason: unknown) => typeof reason === 'object' && reason !== null && 'code' in reason,
}));

const mockedTakePhoto = takePhoto as jest.Mock;
const mockedGetAddress = getAddressForCoordinates as jest.Mock;
const mockedGetPosition = GetLocation.getCurrentPosition as jest.Mock;

const textOf = (tree: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(tree.toJSON());

function byLabel(tree: ReactTestRenderer.ReactTestRenderer, accessibilityLabel: string) {
    return tree.root.find((node) => node.props.accessibilityLabel === accessibilityLabel);
}

async function takeTreePhoto(tree: ReactTestRenderer.ReactTestRenderer) {
    const button = tree.root.find(
        (node) => node.props.accessibilityLabel === 'Take the tree photo',
    );
    await act(async () => {
        button.props.onPress();
    });
}

function render(props: Partial<React.ComponentProps<typeof AddTreeSheet>> = {}) {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(
            <AddTreeSheet
                visible
                sessionKey={1}
                manualPin={null}
                onRequestManualPin={jest.fn()}
                onSave={jest.fn()}
                onCancel={jest.fn()}
                {...props}
            />,
        );
    });
    return tree;
}

beforeEach(() => {
    mockedGetPosition.mockReset().mockResolvedValue({ latitude: 16.4, longitude: 120.6 });
    mockedGetAddress.mockReset().mockResolvedValue(null);
    mockedTakePhoto.mockClear();
});

test('taking the tree photo reads a live GPS fix and shows it', async () => {
    const tree = render();

    await takeTreePhoto(tree);

    expect(mockedGetPosition).toHaveBeenCalledWith(expect.objectContaining({ enableHighAccuracy: true }));
    expect(textOf(tree)).toContain('16.4');
    expect(textOf(tree)).toContain('120.6');
    expect(textOf(tree)).not.toContain('Getting your location');
});

test('the resolved coordinate is reverse-geocoded and the address is shown', async () => {
    mockedGetAddress.mockResolvedValue('Kennon Road, Benguet');
    const tree = render();

    await takeTreePhoto(tree);

    expect(mockedGetAddress).toHaveBeenCalledWith([120.6, 16.4]);
    expect(textOf(tree)).toContain('Kennon Road, Benguet');
});

test('a GPS failure offers the manual-pin fallback instead of silently failing', async () => {
    mockedGetPosition.mockRejectedValue({ code: 'TIMEOUT', message: 'timed out' });
    const onRequestManualPin = jest.fn();
    const tree = render({ onRequestManualPin });

    await takeTreePhoto(tree);

    expect(textOf(tree)).toContain("Could not get a GPS fix in time");
    const link = byLabel(tree, 'Place the tree\'s pin on the map by hand');
    expect(link).toBeDefined();

    await act(async () => { link!.props.onPress() });
    expect(onRequestManualPin).toHaveBeenCalled();
});

test('a pin placed on the map is adopted, overriding whatever GPS was doing', async () => {
    // A GPS fix that never resolves, so only the manual pin below can be
    // what ends up on screen -- proves the manual choice wins even if a
    // stale fix were to land late.
    mockedGetPosition.mockReturnValue(new Promise(() => {}));
    const tree = render();
    await takeTreePhoto(tree);
    expect(textOf(tree)).toContain('Getting your location');

    ReactTestRenderer.act(() => {
        tree.update(
            <AddTreeSheet
                visible
                sessionKey={1}
                manualPin={[121.0, 16.5]}
                onRequestManualPin={jest.fn()}
                onSave={jest.fn()}
                onCancel={jest.fn()}
            />,
        );
    });

    expect(textOf(tree)).toContain('121');
    expect(textOf(tree)).toContain('16.5');
});

test('a new session (a fresh Add Coffee Tree press) resets the location', async () => {
    const tree = render({ sessionKey: 1 });
    await takeTreePhoto(tree);
    expect(textOf(tree)).toContain('16.4');

    ReactTestRenderer.act(() => {
        tree.update(
            <AddTreeSheet
                visible
                sessionKey={2}
                manualPin={null}
                onRequestManualPin={jest.fn()}
                onSave={jest.fn()}
                onCancel={jest.fn()}
            />,
        );
    });

    expect(textOf(tree)).not.toContain('16.4');
    expect(textOf(tree)).toContain('Take the tree photo to record its location.');
});

test('saving sends the resolved coordinate and address, once both photos are in', async () => {
    mockedGetAddress.mockResolvedValue('Kennon Road, Benguet');
    const onSave = jest.fn();
    const tree = render({ onSave });

    await takeTreePhoto(tree);
    // Leaf photo, via the same mocked capturePhoto
    const leafButton = tree.root.find((node) => node.props.accessibilityLabel === 'Take the leaf photo');
    await act(async () => { leafButton.props.onPress() });

    const save = tree.root.findAllByType(Button).find((b) => b.props.children === 'Save Tree');
    await act(async () => { save!.props.onPress() });

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
        coordinates: [120.6, 16.4],
        address: 'Kennon Road, Benguet',
    }));
});
