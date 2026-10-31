import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Button } from 'react-native-paper';
import GetLocation from 'react-native-get-location';
import AddTreeSheet from '../src/components/farm/AddTreeSheet';
import { choosePhoto, takePhoto } from '../src/services/photos/capturePhoto';
import { getAddressForCoordinates } from '../src/services/gis/geocoding';
import { classifyLeaf } from '../src/services/scanner/classifyLeaf';
import { checkPhotoFoliage, NOT_A_LEAF_WARNING, NOT_A_TREE_WARNING } from '../src/services/photos/foliageCheck';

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
jest.mock('../src/services/photos/foliageCheck', () => ({
    ...jest.requireActual('../src/services/photos/foliageCheck'),
    checkPhotoFoliage: jest.fn(async () => null),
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

async function press(tree: ReactTestRenderer.ReactTestRenderer, accessibilityLabel: string) {
    const button = byLabel(tree, accessibilityLabel);
    await act(async () => {
        button.props.onPress();
    });
}

async function pickDatePlanted(tree: ReactTestRenderer.ReactTestRenderer, date: Date) {
    await press(tree, 'Choose the date the tree was planted');
    const picker = tree.root.find((node) => (node.type as unknown) === 'DateTimePicker');
    await act(async () => { picker.props.onValueChange({}, date) });
}

async function pressSave(tree: ReactTestRenderer.ReactTestRenderer) {
    const save = tree.root.findAllByType(Button).find((b) => b.props.children === 'Save tree');
    await act(async () => { save!.props.onPress() });
}

beforeEach(() => {
    mockedGetPosition.mockReset().mockResolvedValue({ latitude: 16.4, longitude: 120.6 });
    mockedGetAddress.mockReset().mockResolvedValue(null);
    mockedTakePhoto.mockClear();
    (checkPhotoFoliage as jest.Mock).mockReset().mockResolvedValue(null);
    (classifyLeaf as jest.Mock).mockReset().mockResolvedValue({ variety: 'arabica', confidence: 0.8 });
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

test('a tree photo from the gallery does not take today\'s GPS location; it asks for a pin', async () => {
    const onRequestManualPin = jest.fn();
    const onSave = jest.fn();
    const tree = render({ onRequestManualPin, onSave });

    await press(tree, 'Choose the tree photo from the gallery');

    expect(choosePhoto).toHaveBeenCalled();
    expect(mockedGetPosition).not.toHaveBeenCalled();
    expect(textOf(tree)).toContain("A photo from the gallery doesn't carry its location");
    await press(tree, 'Place the tree\'s pin on the map by hand');
    expect(onRequestManualPin).toHaveBeenCalled();

    // Without a pin, saving still says the location is missing
    await press(tree, 'Take the leaf photo');
    await pickDatePlanted(tree, new Date(2019, 5, 1));
    await pressSave(tree);
    expect(onSave).not.toHaveBeenCalled();
    expect(textOf(tree)).toContain('Add the location before saving.');
});

test('swapping a camera photo for a gallery one drops the camera photo\'s GPS fix', async () => {
    const tree = render();
    await takeTreePhoto(tree);
    expect(textOf(tree)).toContain('16.4');

    await press(tree, 'Choose another tree photo from the gallery');

    expect(textOf(tree)).not.toContain('16.4');
    expect(textOf(tree)).toContain("A photo from the gallery doesn't carry its location");
});

test('a pin placed by hand survives picking a gallery photo afterwards', async () => {
    const tree = render();
    ReactTestRenderer.act(() => {
        tree.update(
            <AddTreeSheet visible sessionKey={1} manualPin={[121.0, 16.5]}
                onRequestManualPin={jest.fn()} onSave={jest.fn()} onCancel={jest.fn()} />,
        );
    });

    await press(tree, 'Choose the tree photo from the gallery');

    expect(textOf(tree)).toContain('16.5');
    expect(textOf(tree)).not.toContain("doesn't carry its location");
});

test('a tree photo that does not look like foliage gets a warning, but can still be saved', async () => {
    (checkPhotoFoliage as jest.Mock).mockResolvedValue({ looksLikeFoliage: false, vegetationFraction: 0.02 });
    const onSave = jest.fn();
    const tree = render({ onSave });

    await takeTreePhoto(tree);
    expect(checkPhotoFoliage).toHaveBeenCalledWith('file:///tree.jpg');
    expect(textOf(tree)).toContain(NOT_A_TREE_WARNING);

    await press(tree, 'Take the leaf photo');
    await pickDatePlanted(tree, new Date(2019, 5, 1));
    await pressSave(tree);
    expect(onSave).toHaveBeenCalled();
});

test('no tree warning when the photo looks fine, or the check has no answer', async () => {
    (checkPhotoFoliage as jest.Mock).mockResolvedValueOnce({ looksLikeFoliage: true, vegetationFraction: 0.9 });
    const tree = render();
    await takeTreePhoto(tree);
    expect(textOf(tree)).not.toContain(NOT_A_TREE_WARNING);

    (checkPhotoFoliage as jest.Mock).mockResolvedValueOnce(null);
    await press(tree, 'Retake the tree photo');
    expect(textOf(tree)).not.toContain(NOT_A_TREE_WARNING);
});

test('the server saying the leaf photo is not a leaf shows a warning', async () => {
    (classifyLeaf as jest.Mock).mockResolvedValue({ variety: 'robusta', confidence: 0.55, plausible_leaf: false });
    const tree = render();

    await press(tree, 'Take the leaf photo');

    expect(textOf(tree)).toContain(NOT_A_LEAF_WARNING);
});

test('an older server with no leaf check shows no warning', async () => {
    (classifyLeaf as jest.Mock).mockResolvedValue({ variety: 'robusta', confidence: 0.55 });
    const tree = render();

    await press(tree, 'Take the leaf photo');

    expect(textOf(tree)).not.toContain(NOT_A_LEAF_WARNING);
});

test('the date planted starts empty and must be entered by the farmer', async () => {
    const onSave = jest.fn();
    const tree = render({ onSave });
    expect(textOf(tree)).toContain('When was it planted?');

    await takeTreePhoto(tree);
    await press(tree, 'Take the leaf photo');
    await pressSave(tree);

    expect(onSave).not.toHaveBeenCalled();
    expect(textOf(tree)).toContain('Add the date planted before saving.');
});

test('saving sends the resolved coordinate, address and the date the farmer picked', async () => {
    mockedGetAddress.mockResolvedValue('Kennon Road, Benguet');
    const onSave = jest.fn();
    const tree = render({ onSave });
    const planted = new Date(2019, 5, 1);

    await takeTreePhoto(tree);
    await press(tree, 'Take the leaf photo');
    await pickDatePlanted(tree, planted);
    expect(textOf(tree)).not.toContain('When was it planted?');
    await pressSave(tree);

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
        coordinates: [120.6, 16.4],
        address: 'Kennon Road, Benguet',
        datePlanted: planted,
    }), false);
});

test('a new session clears the date planted too', async () => {
    const tree = render({ sessionKey: 1 });
    await pickDatePlanted(tree, new Date(2019, 5, 1));
    expect(textOf(tree)).not.toContain('When was it planted?');

    ReactTestRenderer.act(() => {
        tree.update(
            <AddTreeSheet visible sessionKey={2} manualPin={null}
                onRequestManualPin={jest.fn()} onSave={jest.fn()} onCancel={jest.fn()} />,
        );
    });

    expect(textOf(tree)).toContain('When was it planted?');
});
