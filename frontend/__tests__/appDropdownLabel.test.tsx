import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

/** QA 2026-11-08 finding 4: the farm list was read as "undefined flatlist". */
const captured: Record<string, unknown>[] = [];
jest.mock('react-native-element-dropdown', () => ({
    Dropdown: (props: Record<string, unknown>) => { captured.push(props); return null; },
}));
import AppDropdown from '../src/components/wrappers/AppDropdown';

test('the dropdown and its list are named after the placeholder', () => {
    ReactTestRenderer.act(() => {
        ReactTestRenderer.create(
            <AppDropdown data={[]} labelField="label" valueField="value" placeholder="Choose farm" onChange={() => undefined} />,
        );
    });
    const props = captured[captured.length - 1];
    expect(props.accessibilityLabel).toBe('Choose farm');
    expect((props.flatListProps as { accessibilityLabel: string }).accessibilityLabel).toBe('Choose farm: list');
});

test('the whole field is the tap target: a spacer fills the tappable row', () => {
    const props = captured[captured.length - 1];
    const renderLeft = props.renderLeftIcon as () => React.ReactElement;
    const spacer = renderLeft();
    const { StyleSheet } = require('react-native');
    expect(StyleSheet.flatten((spacer.props as { style: unknown }).style).minHeight).toBe(54);
});
