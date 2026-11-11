import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { StyleSheet } from 'react-native';
import LoginScreen from '../src/screens/auth/LoginScreen';

/** QA 2026-11-09 U5: the Sign up link was a 53x20dp word. */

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

test('the Sign up link is a whole 48dp line that opens Sign up', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<LoginScreen />)
    })
    const link = tree.root.find((node) => node.props.accessibilityLabel === 'Sign up' && typeof node.props.onPress === 'function')
    expect((StyleSheet.flatten(link.props.style) as { minHeight?: number }).minHeight).toBeGreaterThanOrEqual(48)
    ReactTestRenderer.act(() => { link.props.onPress() })
    expect(mockNavigate).toHaveBeenCalledWith('Signup')
});
