import { treeIdLabel } from '../src/utils/treeDisplayId';

describe('treeIdLabel', () => {
    it('shows the server-assigned ID', () => {
        expect(treeIdLabel({ displayId: 'SCP-01-T001' })).toBe('SCP-01-T001');
    });
    it('says the ID is waiting for a tree still in the upload queue', () => {
        expect(treeIdLabel({ displayId: undefined, syncState: 'pending' as never })).toMatch(/in queue/);
    });
    it('shows nothing for an old tree with no ID', () => {
        expect(treeIdLabel({ displayId: null })).toBeNull();
    });
});
