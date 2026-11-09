import { act, create } from 'react-test-renderer';
import BoundaryEditor from '../src/components/farm/BoundaryEditor';
import { Corner, edgeMidpoint, insertAfter, moveCorner, openRing, removeCorner, simplifyRing } from '../src/utils/boundaryEdit';

const SQUARE: Corner[] = [[0, 0], [2, 0], [2, 2], [0, 2]];

describe('boundary edits', () => {
    test('the closing corner the server repeats is dropped', () => {
        expect(openRing([...SQUARE, [0, 0]])).toEqual(SQUARE);
        expect(openRing(SQUARE)).toEqual(SQUARE);
        expect(openRing(null)).toEqual([]);
    });

    test('a dragged corner moves, the rest stay', () => {
        expect(moveCorner(SQUARE, 1, [3, -1])).toEqual([[0, 0], [3, -1], [2, 2], [0, 2]]);
    });

    test('+ adds a corner halfway along the edge, after its first corner; the last edge closes the ring', () => {
        expect(edgeMidpoint(SQUARE, 0)).toEqual([1, 0]);
        expect(edgeMidpoint(SQUARE, 3)).toEqual([0, 1]);
        expect(insertAfter(SQUARE, 0, edgeMidpoint(SQUARE, 0))).toEqual([[0, 0], [1, 0], [2, 0], [2, 2], [0, 2]]);
    });

    test('a map tap adds after the chosen corner, or at the end with none chosen', () => {
        expect(insertAfter(SQUARE, 2, [3, 3])).toEqual([[0, 0], [2, 0], [2, 2], [3, 3], [0, 2]]);
        expect(insertAfter(SQUARE, null, [3, 3])).toEqual([...SQUARE, [3, 3]]);
    });

    test('the automatic outline is thinned to the corners that shape it', () => {
        // A 100 m square whose corners are rounded with many points 1 m apart
        const d = 0.0009;
        const rounded: Corner[] = [];
        for (const [x, y] of [[0, 0], [d, 0], [d, d], [0, d]] as Corner[]) {
            rounded.push([120 + x, 16 + y], [120 + x + 0.000005, 16 + y + 0.000005]);
        }
        const simple = simplifyRing(rounded);
        expect(simple.length).toBe(4);
        expect(simplifyRing(SQUARE)).toEqual(SQUARE);
    });

    test('− removes the corner', () => {
        expect(removeCorner(SQUARE, 1)).toEqual([[0, 0], [2, 2], [0, 2]]);
    });
});

describe('the boundary handles', () => {
    function render(selected: number | null) {
        const handlers = { onSelect: jest.fn(), onMove: jest.fn(), onInsertAfter: jest.fn() };
        let tree!: ReturnType<typeof create>;
        act(() => {
            tree = create(<BoundaryEditor corners={SQUARE} selected={selected} {...handlers} />);
        });
        return { tree, handlers };
    }

    test('every corner can be dragged, and dropping it reports where', () => {
        const { tree, handlers } = render(null);
        const corners = tree.root.findAll((node) => (node.type as unknown) === 'PointAnnotation');

        expect(corners).toHaveLength(4);
        expect(corners.every((corner) => corner.props.draggable)).toBe(true);
        act(() => corners[2].props.onDragEnd({ geometry: { coordinates: [5, 6] } }));
        expect(handlers.onMove).toHaveBeenCalledWith(2, [5, 6]);
    });

    test('there is a + on every edge of a closed shape, and no small − on the map', () => {
        const none = render(null);
        expect(none.tree.root.findAll((node) => node.props.accessibilityLabel === 'Add a point on this line' && node.props.onPress)).toHaveLength(4);

        // Removing a point is the wide button in the bottom bar now
        const chosen = render(1);
        expect(chosen.tree.root.findAll((node) => node.props.accessibilityLabel === 'Remove this point')).toHaveLength(0);

        const add = chosen.tree.root.findAll((node) => node.props.accessibilityLabel === 'Add a point on this line' && node.props.onPress)[3];
        act(() => add.props.onPress());
        expect(chosen.handlers.onInsertAfter).toHaveBeenCalledWith(3);
    });

    test('every handle is a 48dp touch target, however small its dot', () => {
        const { tree } = render(0);
        const flat = (style: unknown) => Object.assign({}, ...([style].flat(3).filter(Boolean) as object[]));
        const targets = tree.root.findAll((node) => {
            const style = flat(node.props.style);
            return (node.type as unknown) === 'View' && style.width === 48 && style.height === 48;
        });
        const pressables = tree.root.findAll((node) => node.props.accessibilityLabel === 'Add a point on this line' && node.props.onPress);
        expect(pressables.every((node) => flat(node.props.style).width === 48 && flat(node.props.style).height === 48)).toBe(true);
        expect(targets.length).toBeGreaterThanOrEqual(4);
    });
});
