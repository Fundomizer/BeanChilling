import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import MapLoadError from '../src/components/farm/MapLoadError';

/** QA C-list: a failed tree load looked like a farm with no trees. */
test('says the trees did not load and retries on tap', () => {
    const onRetry = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => { tree = ReactTestRenderer.create(<MapLoadError message="Couldn't load this farm's trees." onRetry={onRetry} />); });
    expect(JSON.stringify(tree.toJSON())).toContain("Couldn't load this farm's trees.");
    const retry = tree.root.find((node) => node.props.accessibilityLabel === 'Try again' && typeof node.props.onPress === 'function');
    ReactTestRenderer.act(() => retry.props.onPress());
    expect(onRetry).toHaveBeenCalled();
});
