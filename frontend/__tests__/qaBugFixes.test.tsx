import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Button } from 'react-native-paper';
import ScannerScreen, { VARIETY_STEP_MS, otherVarietyPercent } from '../src/screens/home/ScannerScreen';
import AddTreeSheet from '../src/components/farm/AddTreeSheet';

/**
 * The leaf Scanner's result states, and the Add coffee tree sheet's Save
 * button (a QA bug on the released build: it used to end in a dead end).
 */

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ navigate: mockNavigate, setOptions: jest.fn() }),
    useIsFocused: () => true,
    useFocusEffect: jest.fn(),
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

// The leaf model isn't available locally (the route answers 503), so each
// test sets the answer the scanner gets
let mockResult: Record<string, unknown> | null = null;
jest.mock('../src/hooks/useLeafScanner', () => ({
    useLeafScanner: () => ({
        scan: jest.fn(),
        reset: jest.fn(),
        submitting: false,
        error: null,
        result: mockResult,
    }),
}));

jest.mock('../src/services/scanner/classifyLeaf', () => ({ classifyLeaf: jest.fn() }));

const mockGetTree = jest.fn();
jest.mock('../src/services/gis/getCoffeeMarkers', () => ({ getCoffeeTreeById: (id: string) => mockGetTree(id) }));
jest.mock('../src/services/farms/getFarms', () => ({
    getFarms: async () => [
        { id: '2', name: 'Near', access: 'owner', coordinates: [120.599, 16.402] },
        { id: '3', name: 'Far', access: 'owner', coordinates: [120.487, 16.496] },
    ],
}));

const NOTES = 'Trained on data_field_v2 -- 50 Arabica / 50 Robusta ... (technical detail)';

const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
    JSON.stringify(tree.toJSON());

const buttonLabelled = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
    tree.root.findAllByType(Button).find((button) => button.props.children === label);

/** A press target by its accessible name, or by the text on it. */
function control(tree: ReactTestRenderer.ReactTestRenderer, label: string) {
    const byName = tree.root.findAll((node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0];
    if (byName) return byName;
    const text = tree.root.findAll((node) => node.props.children === label && typeof node.type !== 'string')[0];
    if (!text) throw new Error(`Nothing labelled "${label}" on screen`);
    let node = text.parent!;
    while (typeof node.props.onPress !== 'function') node = node.parent!;
    return node;
}

async function press(tree: ReactTestRenderer.ReactTestRenderer, label: string) {
    const button = buttonLabelled(tree, label) ?? control(tree, label);
    await act(async () => {
        await button.props.onPress();
    });
}

const selected = (tree: ReactTestRenderer.ReactTestRenderer, variety: 'Arabica' | 'Robusta') =>
    control(tree, variety).props.accessibilityState?.selected === true;

describe('Scanner result states (Figma Result / Uncertain / Rejected)', () => {
    async function scanned(result: Record<string, unknown>) {
        mockResult = result;
        let tree!: ReactTestRenderer.ReactTestRenderer;
        await act(async () => {
            tree = ReactTestRenderer.create(<ScannerScreen />);
        });
        await press(tree, 'Choose from gallery');
        // Step 2 of "Checking the photo..." shows briefly before the result
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, VARIETY_STEP_MS + 50));
        });
        return tree;
    }

    beforeEach(() => mockNavigate.mockClear());

    test('at 80% or more the variety is suggested, and the notes stay behind Show model details', async () => {
        const tree = await scanned({ variety: 'arabica', confidence: 0.87, validated: false, notes: NOTES, plausible_leaf: true });

        expect(textOf(tree)).toContain('Coffee leaf detected');
        expect(textOf(tree)).toContain('Robusta 13%. Pilot model: it can be wrong');
        expect(selected(tree, 'Arabica')).toBe(true);
        expect(textOf(tree)).not.toContain('data_field_v2');

        await press(tree, 'Show model details');
        expect(textOf(tree)).toContain('data_field_v2');
    });

    test('below 80% nothing is selected', async () => {
        const tree = await scanned({ variety: 'arabica', confidence: 0.54, validated: false, notes: '', plausible_leaf: true });

        expect(textOf(tree)).toContain('Not sure which variety this is');
        expect(textOf(tree)).toContain('Below 80%, so nothing is selected');
        expect(selected(tree, 'Arabica')).toBe(false);
        expect(selected(tree, 'Robusta')).toBe(false);
    });

    test('something that is not a leaf gets no variety, and the tree can still be added', async () => {
        const tree = await scanned({ variety: 'robusta', confidence: 0.91, validated: false, notes: '', plausible_leaf: false });

        expect(textOf(tree)).toContain("This doesn't look like a coffee leaf");
        expect(textOf(tree)).not.toContain('Coffee leaf detected');
        expect(() => control(tree, 'Add tree anyway')).not.toThrow();
    });

    test("Add as new tree opens Add tree for the nearest farm with this leaf, its variety and attributes", async () => {
        const tree = await scanned({ variety: 'arabica', confidence: 0.87, validated: false, notes: '', plausible_leaf: true });

        await press(tree, 'Glossy surface');
        await press(tree, 'Add as new tree (Arabica)');

        expect(mockNavigate).toHaveBeenCalledWith('AddTree', {
            farmId: '2',
            leaf: {
                leafPhotoUri: 'file:///leaf.jpg',
                coordinates: undefined,
                variety: 'arabica',
                confidence: 0.87,
                leafAttributes: ['glossy_surface'],
            },
        });
    });

    test('step 1 shows as done before the variety step, then the result appears', async () => {
        mockResult = { variety: 'arabica', confidence: 0.87, validated: false, notes: '', plausible_leaf: true };
        let tree!: ReactTestRenderer.ReactTestRenderer;
        await act(async () => {
            tree = ReactTestRenderer.create(<ScannerScreen />);
        });
        await press(tree, 'Choose from gallery');

        expect(textOf(tree)).toContain('Checking the photo…');
        expect(textOf(tree)).not.toContain('Coffee leaf detected');

        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, VARIETY_STEP_MS + 50));
        });
        expect(textOf(tree)).toContain('Coffee leaf detected');
    });

    test('Retake photo goes back to the camera', async () => {
        const tree = await scanned({ variety: 'arabica', confidence: 0.87, validated: false, notes: '', plausible_leaf: true });

        await press(tree, 'Retake photo');

        expect(textOf(tree)).toContain('Take a photo of one coffee leaf, or point at a tree');
    });
});

describe('One scanner for leaves and QR tags', () => {
    async function camera() {
        let tree!: ReactTestRenderer.ReactTestRenderer;
        await act(async () => {
            tree = ReactTestRenderer.create(<ScannerScreen />);
        });
        const onReadQr = tree.root.findAll((node) => node.props.onReadQr)[0].props.onReadQr;
        return onReadQr as (value: string) => Promise<void>;
    }

    beforeEach(() => {
        mockNavigate.mockClear();
        mockGetTree.mockReset();
    });

    test("a tree's QR tag in view opens that tree", async () => {
        mockGetTree.mockResolvedValue({ id: '42' });
        const onReadQr = await camera();

        await act(async () => {
            await onReadQr('TREE-42');
        });

        expect(mockGetTree).toHaveBeenCalledWith('42');
        expect(mockNavigate).toHaveBeenCalledWith('TreeDetails', { tree: { id: '42' } });
    });

    test('any other QR code is ignored and the leaf scan carries on', async () => {
        const onReadQr = await camera();

        await act(async () => {
            await onReadQr('https://example.com');
        });

        expect(mockGetTree).not.toHaveBeenCalled();
        expect(mockNavigate).not.toHaveBeenCalled();
    });
});

describe('Save tree', () => {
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

        await press(tree, 'Save tree');

        // No photo has been taken, so its automatic location lookup never ran either
        expect(textOf(tree)).toContain(
            'Add the tree photo and the leaf photo and the location and the date planted before saving.',
        );
        expect(onSave).not.toHaveBeenCalled();
    });

    test('the button is not disabled just because a photo is missing', async () => {
        const { tree } = await sheet();

        expect(buttonLabelled(tree, 'Save tree')?.props.disabled).toBe(false);
    });
});

// Adviser feedback #1: the other variety's score comes from the server's scores
// when it sends them, so a model with a "not a coffee leaf" class still shows
// the right number.
describe('otherVarietyPercent', () => {
    const base = { variety: 'arabica' as const, confidence: 0.6, validated: false, notes: '' };

    it('falls back to what a two-class model leaves over', () => {
        expect(otherVarietyPercent(base, 60)).toBe(40);
    });

    it("uses the other variety's own score when the server sends scores", () => {
        const result = {
            ...base,
            scores: [
                { label: 'arabica', score: 0.6 },
                { label: 'not_coffee_leaf', score: 0.3 },
                { label: 'robusta', score: 0.1 },
            ],
        };
        expect(otherVarietyPercent(result, 60)).toBe(10);
    });
});
