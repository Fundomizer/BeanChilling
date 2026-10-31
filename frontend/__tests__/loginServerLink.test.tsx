import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import LoginScreen from '../src/screens/auth/LoginScreen';

/**
 * A phone whose saved server address has gone stale can't sign in, and Server
 * Connection used to be reachable only once signed in -- so it could not be
 * fixed. The sign-in screen now links to it.
 */

const mockNavigate = jest.fn();
// Sign in keeps its buttons clear of the navigation bar; the tab navigator it
// reads that from isn't part of this test
jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock('react-native-device-info', () => ({
    __esModule: true,
    default: { getVersion: () => '0.2.2-alpha', getBuildNumber: () => '6' },
}));
jest.mock('../src/hooks/useAuth', () => ({
    useAuth: () => ({ login: jest.fn(), submitting: false, error: null }),
}));

test('the sign-in screen has a Server connection link that opens Server Connection', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<LoginScreen />)
    })

    const link = tree.root.findAll((node) => node.props.children === 'Server connection' && typeof node.props.onPress === 'function')[0]
    expect(link).toBeDefined()

    ReactTestRenderer.act(() => { link.props.onPress() })

    expect(mockNavigate).toHaveBeenCalledWith('ServerConnection')
});

test('the sign-in screen shows which version is installed', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<LoginScreen />)
    })

    const shown = tree.root.findAll((node) => node.props.children === 'Version 0.2.2-alpha (build 6)')
    expect(shown.length).toBeGreaterThan(0)
});
