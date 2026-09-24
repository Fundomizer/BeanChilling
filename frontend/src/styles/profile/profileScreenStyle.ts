import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

/**
 * A filled hero block carrying the person, then a plain list of destinations on
 * the page ground - no card, just rules between the rows.
 */
export const profileScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        paddingBottom: 32,
    },
    hero: {
        backgroundColor: COLORS.headerSurface,
        alignItems: 'center',
        paddingTop: 28,
        paddingBottom: 26,
        gap: 10,
    },
    name: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.title,
        color: COLORS.onHeaderSurface,
    },
    role: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.onHeaderSurfaceMuted,
    },
    // Stands in for the avatar and name when the profile could not be fetched
    heroError: {
        alignItems: 'center',
        gap: 6,
        paddingVertical: 24,
        paddingHorizontal: SPACING.screen.horizontal,
    },
    heroRetry: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.normal,
        textDecorationLine: 'underline',
        color: COLORS.onHeaderSurface,
    },
    // A circle on the hero rather than a slot in the header, as the design draws it
    settingsButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.headerControl,
        marginTop: 4,
    },
    menu: {
        paddingHorizontal: SPACING.screen.horizontal,
    },
    logoutRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingVertical: 18,
    },
    // The one destructive action, marked by its tinted glyph well
    logoutBadge: {
        width: 40,
        height: 40,
        borderRadius: COMPONENT_STYLES.buttonBorderRadius + 5,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.dangerSurface,
    },
    logoutLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.inkText,
    },
})
