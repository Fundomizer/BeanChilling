import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import ActionButton from '../src/components/common/ActionButton';
import { COMPONENT_STYLES } from '../src/styles/theme';

/** QA C-list: disabled buttons were only dimmed (no state for TalkBack) and low contrast. */
test('a disabled button tells TalkBack it is disabled', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => { tree = ReactTestRenderer.create(<ActionButton label="Sign in" onPress={() => undefined} disabled />); });
    const button = tree.root.find((node) => node.props.accessibilityLabel === 'Sign in' && node.props.accessibilityState);
    expect(button.props.accessibilityState).toEqual({ disabled: true, busy: false });
});
test('disabled dimming keeps white-on-green at least 3:1', () => {
    expect(COMPONENT_STYLES.disabledOpacity).toBeGreaterThanOrEqual(0.7);
});
