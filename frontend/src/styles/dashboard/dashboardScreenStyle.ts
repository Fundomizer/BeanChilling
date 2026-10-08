import { StyleSheet } from 'react-native';
import { CARD_SHADOW_SOFT, COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

export const dashboardScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    // No horizontal padding here: the header block runs to both edges
    content: {
        paddingBottom: 32,
    },
    // Everything below the header sits inside the screen gutter
    gutter: {
        paddingHorizontal: SPACING.screen.horizontal,
        paddingTop: 20,
        gap: SPACING.screen.sectionGap,
    },
    section: {
        gap: 12,
    },
    quickActionRow: {
        flexDirection: 'row',
        gap: SPACING.grid.gutter,
    },
    // The activity rows stack inside one card rather than banding the screen
    activityCard: {
        backgroundColor: COLORS.surface,
        borderRadius: COMPONENT_STYLES.cardBorderRadius,
        overflow: 'hidden',
        ...CARD_SHADOW_SOFT,
    },
    activityTime: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.mutedText,
        // Sits on the headline's line, like the marker
        marginTop: 3,
    },
    emptyText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
        textAlign: 'center',
    },
})
