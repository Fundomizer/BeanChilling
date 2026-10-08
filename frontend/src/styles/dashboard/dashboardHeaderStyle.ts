import { StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';

/**
 * The wordmark sits on the page cream; only the greeting is on the filled
 * block, and that block runs to both screen edges.
 */
export const dashboardHeaderStyles = StyleSheet.create({
    strip: {
        backgroundColor: COLORS.background,
        paddingHorizontal: SPACING.screen.horizontal,
        paddingTop: 6,
        paddingBottom: 12,
        // The wordmark left, the notification bell right
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    wordmark: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.medium,
        color: COLORS.headerSurface,
    },
    block: {
        backgroundColor: COLORS.headerSurface,
        paddingHorizontal: SPACING.screen.horizontal,
        paddingTop: 18,
        paddingBottom: 22,
        gap: 2,
    },
    greeting: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.onHeaderSurfaceMuted,
    },
    name: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.title,
        color: COLORS.onHeaderSurface,
    },
    context: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.onHeaderSurfaceMuted,
        marginTop: 6,
    },
})
