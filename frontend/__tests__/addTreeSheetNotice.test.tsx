import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import AddTreeSheet from '../src/components/farm/AddTreeSheet';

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


/** QA 2026-11-09 B7: "Tree saved…" was a Snackbar under the sheet, never seen with it open. */
function render(notice: string | null) {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
        tree = ReactTestRenderer.create(
            <AddTreeSheet visible sessionKey={1} manualPin={null} onRequestManualPin={jest.fn()}
                onSave={jest.fn()} onCancel={jest.fn()} notice={notice} />,
        );
    });
    return tree;
}

test('the sheet shows a save notice while it is open', () => {
    const tree = render("Tree saved. Take the next tree's photo.");
    expect(JSON.stringify(tree.toJSON())).toContain("Tree saved. Take the next tree's photo.");
});

test('no notice, no message', () => {
    const tree = render(null);
    expect(JSON.stringify(tree.toJSON())).not.toContain('Tree saved');
});
