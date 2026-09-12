import { StyleSheet } from 'react-native';
import { CARD_SHADOW_SOFT, COLORS, COMPONENT_STYLES, SPACING } from '../theme';

export const farmOverviewStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        paddingHorizontal: SPACING.screen.horizontal,
        paddingTop: 20,
        paddingBottom: 32,
        gap: SPACING.screen.sectionGap,
    },
    section: {
        gap: 12,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: COMPONENT_STYLES.cardBorderRadius,
        paddingHorizontal: SPACING.card.padding,
        paddingTop: SPACING.card.padding,
        // The last summary row's rule sits flush with the card edge
        paddingBottom: 4,
        ...CARD_SHADOW_SOFT,
    },
})
