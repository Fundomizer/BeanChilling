import { StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';

/**
 * A slim strip in the header's own dark brown, so it reads as part of the
 * app's chrome rather than an error; the dot carries the state.
 */
export const connectionBannerStyles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: SPACING.screen.horizontal,
        paddingVertical: 6,
        backgroundColor: COLORS.headerSurface,
    },
    online: {
        backgroundColor: COLORS.accentGreen,
    },
    // Something waits on the user: amber, the same warning tone as the offline dot
    attention: {
        backgroundColor: COLORS.amber,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.amber,
    },
    onlineDot: {
        backgroundColor: COLORS.onHeaderSurface,
    },
    label: {
        flex: 1,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.onHeaderSurface,
    },
    retry: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        textDecorationLine: 'underline',
        color: COLORS.onHeaderSurface,
    },
});
