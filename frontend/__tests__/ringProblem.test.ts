import { ringProblem } from '../src/utils/boundaryEdit';

/** QA 2026-11-09 B2: a bow-tie boundary was saved. Same rules as the server. */
test('a plain outline can be saved', () => {
    expect(ringProblem([[0, 0], [1, 0], [1, 1], [0, 1]])).toBeNull();
});
test('a bow-tie is refused', () => {
    expect(ringProblem([[0, 0], [1, 1], [1, 0], [0, 1]])).toMatch(/cross/);
});
test('corners in a line have no area', () => {
    expect(ringProblem([[0, 0], [1, 1], [2, 2]])).toMatch(/no area/);
});
test('fewer than 3 different corners', () => {
    expect(ringProblem([[0, 0], [1, 1]])).toMatch(/3 different corners/);
});
test('the closing corner sent by the server is ignored', () => {
    expect(ringProblem([[0, 0], [1, 0], [1, 1], [0, 0]])).toBeNull();
});
