import type { StackNavigationOptions } from '@react-navigation/stack';

/**
 * How screens come in. Pages slide in from the right and go back the same
 * way; forms and pickers rise from the bottom like the sheets; the camera
 * and the full explanation fade. One duration, so the app feels like one
 * thing. With reduced motion on, every screen simply switches.
 */
const RISES = new Set(['HarvestForm', 'FarmForm', 'TreeForm', 'ChooseLocation', 'EditInformation', 'ChangePassword', 'DeleteAccount', 'ServerConnection'])
const FADES = new Set(['GuestScanQr', 'ScanQr', 'HowEstimated', 'Auth', 'Home'])

export const MOTION_MS = 220

export function stackMotion(routeName: string, reducedMotion: boolean): StackNavigationOptions {
    if (reducedMotion) return { animation: 'none', gestureEnabled: false }
    const animation = RISES.has(routeName) ? 'slide_from_bottom' : FADES.has(routeName) ? 'fade' : 'slide_from_right'
    return {
        animation,
        gestureEnabled: animation !== 'fade',
        gestureDirection: animation === 'slide_from_bottom' ? 'vertical' : 'horizontal',
        transitionSpec: {
            open: { animation: 'timing', config: { duration: MOTION_MS } },
            close: { animation: 'timing', config: { duration: MOTION_MS } },
        },
    }
}
