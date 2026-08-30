import { StyleSheet } from 'react-native'
import { COLORS, SPACING, TYPOGRAPHY } from '../theme'

export const dashboardScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        paddingHorizontal: SPACING.screen.horizontal,
        paddingTop: 16,
        paddingBottom: 32,
        gap: SPACING.screen.sectionGap,
    },
    section: {
        gap: 14,
    },
    headerIcon: {
        opacity: 0.8,
    },
    loader: {
        paddingVertical: 32,
    },
    stateBlock: {
        alignItems: 'center',
        gap: 6,
        paddingVertical: 24,
    },
    stateText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
        textAlign: 'center',
    },
    retry: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
        textDecorationLine: 'underline',
    },
})
