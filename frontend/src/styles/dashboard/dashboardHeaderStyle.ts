import { StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';

/** Full-bleed block: it runs to both screen edges and under the status bar. */
export const dashboardHeaderStyles = StyleSheet.create({
    block: {
        backgroundColor: COLORS.headerSurface,
        paddingHorizontal: SPACING.screen.horizontal,
        paddingTop: 14,
        paddingBottom: 24,
        gap: 6,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    wordmark: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.normal,
        letterSpacing: TYPOGRAPHY.tracking.wide,
        color: COLORS.onHeaderSurface,
    },
    greeting: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.big,
        color: COLORS.onHeaderSurface,
    },
    context: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.onHeaderSurfaceMuted,
    },
})
