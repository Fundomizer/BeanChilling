import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import LoginScreen from '../src/screens/auth/LoginScreen';

/**
 * Sign in sits directly under the fields it submits, and the guest way in
 * (Browse farms without an account) is kept apart at the bottom of the screen.
 */

const mockNavigate = jest.fn();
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

function renderedTexts(tree: ReactTestRenderer.ReactTestRenderer): string[] {
    return tree.root
        .findAll((node) => typeof node.type === 'string' && typeof node.props.children === 'string')
        .map((node) => node.props.children as string)
}

test('Sign in renders before Browse farms without an account', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<LoginScreen />)
    })

    const texts = renderedTexts(tree)
    const signIn = texts.indexOf('Sign in')
    const browse = texts.indexOf('Browse farms without an account')
    expect(signIn).toBeGreaterThan(-1)
    expect(browse).toBeGreaterThan(signIn)
});

test('Sign in comes right after the password field and before the Sign up link', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<LoginScreen />)
    })

    const texts = renderedTexts(tree)
    const signIn = texts.indexOf('Sign in')
    expect(signIn).toBeGreaterThan(texts.indexOf('Remember me'))
    expect(signIn).toBeLessThan(texts.indexOf('Sign up'))
});

test('Browse farms without an account opens the guest farm list', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<LoginScreen />)
    })

    const button = tree.root.findAll((node) => node.props.label === 'Browse farms without an account')[0]
    expect(button).toBeDefined()
    ReactTestRenderer.act(() => { button.props.onPress() })
    expect(mockNavigate).toHaveBeenCalledWith('GuestFarms')
});
