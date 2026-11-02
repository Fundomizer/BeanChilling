import { useWindowDimensions } from 'react-native';

/** Font scale at which side-by-side text stops fitting: bars stack, action bars stack, top-bar actions drop their labels. */
export const LARGE_FONT_SCALE = 1.3

/** True when the phone's font size is large enough that rows of text need to stack. */
export function useLargeFont(): boolean {
    return useWindowDimensions().fontScale >= LARGE_FONT_SCALE
}
