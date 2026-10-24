import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Button } from 'react-native-paper';
import ScannerScreen from '../src/screens/home/ScannerScreen';
import AddTreeSheet from '../src/components/farm/AddTreeSheet';

/**
 * Two bugs from QA on the released build, both on screens that ended in a
 * dead end: the leaf Scanner after confirming a result, and the Add Coffee
 * Tree sheet's Save button.
 */

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ navigate: mockNavigate }),
    useIsFocused: () => true,
}));

jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');

jest.mock('../src/services/photos/capturePhoto', () => ({
    takePhoto: jest.fn(async () => ({ status: 'taken', uri: 'file:///leaf.jpg' })),
    choosePhoto: jest.fn(async () => ({ status: 'taken', uri: 'file:///leaf.jpg' })),
    requestCameraAccess: jest.fn(async () => ({ status: 'granted' })),
}));

jest.mock('../src/hooks/useLeafScanner', () => ({
    useLeafScanner: () => ({
        scan: jest.fn(),
        reset: jest.fn(),
        submitting: false,
        error: null,
        result: {
            variety: 'robusta',
            confidence: 0.76,
            validated: false,
            notes: 'Trained on data_field_v2 -- 50 Arabica / 50 Robusta ... (technical detail)',
        },
    }),
}));

jest.mock('../src/services/scanner/classifyLeaf', () => ({ classifyLeaf: jest.fn() }));

const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
    JSON.stringify(tree.toJSON());

const buttonLabelled = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
    tree.root.findAllByType(Button).find((button) => button.props.children === label);

async function press(tree: ReactTestRenderer.ReactTestRenderer, label: string) {
    const button = buttonLabelled(tree, label);
    if (!button) throw new Error(`No "${label}" button on screen`);
    await act(async () => {
        button.props.onPress();
    });
}

describe('Scanner after a result', () => {
    async function scanned() {
        let tree!: ReactTestRenderer.ReactTestRenderer;
        await act(async () => {
            tree = ReactTestRenderer.create(<ScannerScreen />);
        });
        const gallery = tree.root.findAll(
            (node) => node.props.accessibilityLabel === 'Choose from gallery' && node.props.onPress,
        )[0];
        await act(async () => {
            await gallery.props.onPress();
        });
        return tree;
    }

    beforeEach(() => mockNavigate.mockClear());

    test("shows a short notice, not the model's technical notes, until asked", async () => {
        const tree = await scanned();

        expect(textOf(tree)).toContain('early pilot model and can be wrong');
        expect(textOf(tree)).not.toContain('data_field_v2');

        await press(tree, 'About this model');
        expect(textOf(tree)).toContain('data_field_v2');
    });

    test('confirming leaves two clear ways out, not a dead end', async () => {
        const tree = await scanned();

        await press(tree, 'Confirm');

        expect(buttonLabelled(tree, 'Scan another leaf')).toBeDefined();
        expect(buttonLabelled(tree, 'Done')).toBeDefined();
        // and no longer claims the tree flow doesn't exist
        expect(textOf(tree)).not.toContain("isn't built yet");
    });

    test('Done goes back to Home and clears the result', async () => {
        const tree = await scanned();
        await press(tree, 'Confirm');

        await press(tree, 'Done');

        expect(mockNavigate).toHaveBeenCalledWith('Home');
        expect(textOf(tree)).toContain('Point the camera at a coffee leaf');
    });
});

describe('Save Tree', () => {
    async function sheet(onSave = jest.fn()) {
        let tree!: ReactTestRenderer.ReactTestRenderer;
        await act(async () => {
            tree = ReactTestRenderer.create(
                <AddTreeSheet
                    visible
                    sessionKey={1}
                    manualPin={null}
                    onRequestManualPin={jest.fn()}
                    onSave={onSave}
                    onCancel={jest.fn()}
                />,
            );
        });
        return { tree, onSave };
    }

    test('pressing it with no photos says what is missing instead of doing nothing', async () => {
        const { tree, onSave } = await sheet();
        expect(textOf(tree)).not.toContain('before saving');

        await press(tree, 'Save Tree');

        // No photo has been taken, so its automatic location lookup never ran either
        expect(textOf(tree)).toContain(
            'Add the tree photo and the leaf photo and the location and the date planted before saving.',
        );
        expect(onSave).not.toHaveBeenCalled();
    });

    test('the button is not disabled just because a photo is missing', async () => {
        const { tree } = await sheet();

        expect(buttonLabelled(tree, 'Save Tree')?.props.disabled).toBe(false);
    });
});
