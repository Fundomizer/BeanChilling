import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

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
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        paddingHorizontal: SPACING.card.padding,
        paddingTop: SPACING.card.padding,
        // The last summary row's rule sits flush with the card edge
        paddingBottom: 4,
    },
    // Discloses that Average Farm / Nearby Farms are a placeholder comparison,
    // not a tuned benchmark -- see FarmOverviewScreen.tsx
    benchmarkCaption: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.faintInk,
    },
})
