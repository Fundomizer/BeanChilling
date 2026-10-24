import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import CameraHost from '../src/components/camera/CameraHost';
import { PhotoResult, takePhoto } from '../src/services/photos/capturePhoto';

const mockCapture = jest.fn(async () => ({ uri: 'file:///cache/ckcap1.jpg', name: 'ckcap1.jpg', width: 4000, height: 3000 }));

jest.mock('react-native-camera-kit', () => {
    const { forwardRef, useImperativeHandle } = require('react');
    return {
        Camera: forwardRef((_props: object, ref: unknown) => {
            useImperativeHandle(ref, () => ({ capture: mockCapture }));
            return null;
        }),
    };
});

jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

function pressLabelled(tree: ReactTestRenderer.ReactTestRenderer, label: string) {
    const target = tree.root.findAll((node) => node.props.accessibilityLabel === label && node.props.onPress)[0];
    if (!target) throw new Error(`Nothing labelled "${label}" on screen`);
    return act(async () => {
        await target.props.onPress();
    });
}

let mounted: ReactTestRenderer.ReactTestRenderer | null = null;

afterEach(async () => {
    await act(async () => mounted?.unmount());
    mounted = null;
});

async function openCamera() {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
        tree = ReactTestRenderer.create(<CameraHost />);
    });
    mounted = tree;
    let result: Promise<PhotoResult> | undefined;
    await act(async () => {
        result = takePhoto();
    });
    return { tree, result: result! };
}

describe('in-app camera', () => {
    test('Take photo returns the captured picture', async () => {
        const { tree, result } = await openCamera();

        await pressLabelled(tree, 'Take photo');

        await expect(result).resolves.toEqual({ status: 'taken', uri: 'file:///cache/ckcap1.jpg' });
        expect(tree.root.findAll((node) => node.props.accessibilityLabel === 'Take photo')).toHaveLength(0);
    });

    test('Cancel closes the camera without a photo', async () => {
        const { tree, result } = await openCamera();

        await pressLabelled(tree, 'Cancel');

        await expect(result).resolves.toEqual({ status: 'cancelled' });
    });

    test('fails clearly when no camera host is mounted', async () => {
        await expect(takePhoto()).resolves.toEqual({ status: 'failed', reason: 'Could not open the camera.' });
    });
});
