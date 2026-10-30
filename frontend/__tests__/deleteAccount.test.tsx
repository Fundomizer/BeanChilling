import { act, create } from 'react-test-renderer';
import { useDeleteAccount } from '../src/hooks/useDeleteAccount';
import { deleteAccount } from '../src/services/user/getUserProfile';
import { signOut } from '../src/services/auth/session';
import { ApiError } from '../src/services/apiClient';

jest.mock('../src/services/user/getUserProfile', () => ({ deleteAccount: jest.fn() }));
jest.mock('../src/services/auth/session', () => ({
    ...jest.requireActual('../src/services/auth/session'),
    signOut: jest.fn(),
}));

// Runs the hook inside a throwaway component and hands back its latest value.
function renderHook<T>(use: () => T) {
    const result = { current: undefined as unknown as T };
    function Probe() { result.current = use(); return null; }
    act(() => { create(<Probe />); });
    return { result };
}

describe('useDeleteAccount', () => {
    beforeEach(() => jest.clearAllMocks());

    it('signs out after the server deleted the account', async () => {
        (deleteAccount as jest.Mock).mockResolvedValue(undefined);
        const { result } = renderHook(() => useDeleteAccount());

        let ok = false;
        await act(async () => { ok = await result.current.remove('hunter2222'); });

        expect(ok).toBe(true);
        expect(deleteAccount).toHaveBeenCalledWith('hunter2222');
        expect(signOut).toHaveBeenCalled();
    });

    it('stays signed in and explains a wrong password', async () => {
        (deleteAccount as jest.Mock).mockRejectedValue(new ApiError('incorrect_password', 400, { error: 'incorrect_password' }));
        const { result } = renderHook(() => useDeleteAccount());

        await act(async () => { await result.current.remove('wrong'); });

        expect(signOut).not.toHaveBeenCalled();
        expect(result.current.error).toBe('Password is incorrect.');
    });
});
