import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Whether the phone asks for reduced motion (Android: "Remove animations").
 * Screens then switch instead of sliding, and the loading shimmer holds still.
 */
export function useReducedMotion(): boolean {
    const [reduced, setReduced] = useState(false)
    useEffect(() => {
        let live = true
        AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (live) setReduced(on) })
        const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced)
        return () => { live = false; sub.remove() }
    }, [])
    return reduced
}
