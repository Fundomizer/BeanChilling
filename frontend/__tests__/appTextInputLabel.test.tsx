import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { TextInput } from 'react-native';
import AppTextInput from '../src/components/wrappers/AppTextInput';

/** QA round 2: with floating labels (U1) the fields had no TalkBack name. */
test('a labelled field is named by its label', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => { tree = ReactTestRenderer.create(<AppTextInput label="Email" onChangeText={() => undefined} />); });
    const input = tree.root.findByType(TextInput);
    expect(input.props.accessibilityLabel).toBe('Email');
});
test('an explicit accessibilityLabel wins', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => { tree = ReactTestRenderer.create(<AppTextInput label="Email" accessibilityLabel="Owner email" onChangeText={() => undefined} />); });
    expect(tree.root.findByType(TextInput).props.accessibilityLabel).toBe('Owner email');
});
