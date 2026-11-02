import { MOTION_MS, stackMotion } from '../src/navigation/motion';

describe('screen motion', () => {
    test('pages slide in from the right, forms rise, the camera fades, all at one duration', () => {
        expect(stackMotion('FarmDetails', false).animation).toBe('slide_from_right');
        expect(stackMotion('HarvestForm', false).animation).toBe('slide_from_bottom');
        expect(stackMotion('GuestScanQr', false).animation).toBe('fade');
        expect(stackMotion('FarmDetails', false).transitionSpec?.open).toEqual({ animation: 'timing', config: { duration: MOTION_MS } });
    });

    test('with reduced motion on, screens switch with no animation or gesture', () => {
        expect(stackMotion('FarmDetails', true)).toEqual({ animation: 'none', gestureEnabled: false });
    });
});
