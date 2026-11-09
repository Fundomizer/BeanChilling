import { useWindowDimensions } from 'react-native';

/** Font scale at which side-by-side text stops fitting: bars stack, action bars stack, top-bar actions drop their labels. */
// 1.25 rather than 1.3: Android reports the 1.3 setting as 1.2999..., which
// missed the check and left buttons wrapping their labels
export const LARGE_FONT_SCALE = 1.25

/** True when the phone's font size is large enough that rows of text need to stack. */
export function useLargeFont(): boolean {
    return useWindowDimensions().fontScale >= LARGE_FONT_SCALE
}

/** Below this width (dp) a row of label, bar and value, or a title beside labelled top-bar actions, runs out of room. */
export const NARROW_WIDTH = 400

/** True on a large font or a narrow phone: the same rows stack and top-bar actions keep only their icons. */
export function useTightRow(): boolean {
    const { fontScale, width } = useWindowDimensions()
    return fontScale >= LARGE_FONT_SCALE || width < NARROW_WIDTH
}
