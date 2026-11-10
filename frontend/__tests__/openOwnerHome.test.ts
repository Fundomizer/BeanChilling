import { openOwnerHome } from '../src/navigation/openOwnerHome';
import { navigationRef } from '../src/navigation/navigationRef';

/** QA 2026-11-09 B1: back on Home must not lead to the sign-in screens. */
jest.mock('../src/navigation/navigationRef', () => ({
    navigationRef: { isReady: jest.fn(), reset: jest.fn() },
}));

const ref = navigationRef as unknown as { isReady: jest.Mock; reset: jest.Mock };

beforeEach(() => jest.clearAllMocks());

test('signing in replaces the whole stack with Home', () => {
    ref.isReady.mockReturnValue(true);
    const navigate = jest.fn();
    openOwnerHome({ navigate });
    expect(ref.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Home' }] });
    expect(navigate).not.toHaveBeenCalled();
});

test('falls back to a plain navigate before the container is ready', () => {
    ref.isReady.mockReturnValue(false);
    const navigate = jest.fn();
    openOwnerHome({ navigate });
    expect(navigate).toHaveBeenCalledWith('Home');
});
