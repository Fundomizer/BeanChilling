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
        paddingVertical: 8,
        // The redesign's light band (Figma "PendingChanges · Offline")
        backgroundColor: COLORS.rdShell,
    },
    online: {
        backgroundColor: COLORS.rdArabicaContainer,
    },
    // Something waits on the user: the warm harvest tint
    attention: {
        backgroundColor: COLORS.rdHarvestContainer,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdHarvest,
    },
    onlineDot: {
        backgroundColor: COLORS.rdArabica,
    },
    label: {
        flex: 1,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.rdText,
    },
    retry: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.body,
        textDecorationLine: 'underline',
        color: COLORS.rdText,
    },
});
