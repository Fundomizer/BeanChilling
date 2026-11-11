import { treeNameLine } from '../src/utils/treeDisplayId';

/** QA 2026-11-09 B8: a tree's name was only visible in Edit tree. */
test('a named tree shows its name', () => {
    expect(treeNameLine({ name: ' Mother tree ', displayId: 'KF-01-A001' })).toBe('Mother tree');
});
test('no name, or a name that is just the ID, shows nothing extra', () => {
    expect(treeNameLine({ name: '', displayId: 'KF-01-A001' })).toBeNull();
    expect(treeNameLine({ name: '  ', displayId: 'KF-01-A001' })).toBeNull();
    expect(treeNameLine({ name: 'KF-01-A001', displayId: 'KF-01-A001' })).toBeNull();
});
