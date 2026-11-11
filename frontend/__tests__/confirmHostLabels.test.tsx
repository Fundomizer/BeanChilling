import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import ConfirmHost from '../src/components/common/ConfirmHost';
import { confirmDestructive } from '../src/utils/confirmDestructive';

/** QA round 2: the dialog's Discard button was read as an icon glyph plus "Discard". */
test('the dialog buttons are named by their words', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => { tree = ReactTestRenderer.create(<ConfirmHost />); });
    ReactTestRenderer.act(() => { confirmDestructive({ title: 'Discard this tree?', message: 'm', confirmLabel: 'Discard', cancelLabel: 'Keep editing' }); });
    const labels = tree.root.findAll((node) => node.props.accessibilityRole === 'button' && typeof node.props.onPress === 'function')
        .map((node) => node.props.accessibilityLabel);
    expect(labels).toEqual(expect.arrayContaining(['Discard', 'Keep editing']));
});
