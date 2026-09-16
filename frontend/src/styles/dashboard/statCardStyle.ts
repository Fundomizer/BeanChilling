import { StyleSheet } from 'react-native';
import { CARD_SHADOW, CARD_SHADOW_SOFT, COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

export const statCardStyles = StyleSheet.create({
    card: {
        flex: 1,
        minHeight: 212,
        backgroundColor: COLORS.surface,
        borderRadius: COMPONENT_STYLES.cardBorderRadius,
        paddingVertical: SPACING.card.padding,
        paddingHorizontal: 12,
        alignItems: 'center',
        justifyContent: 'space-between',
        ...CARD_SHADOW,
    },
    // Compact tile: about half the illustrated height, left-aligned
    cardCompact: {
        minHeight: 96,
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        paddingHorizontal: 14,
        gap: 10,
        ...CARD_SHADOW_SOFT,
    },
    compactTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 6,
    },
    compactLabel: {
        flex: 1,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.xxSmall,
        letterSpacing: TYPOGRAPHY.tracking.wide,
        textTransform: 'uppercase',
        color: COLORS.sectionLabel,
    },
    compactGlyph: {
        color: COLORS.accentGreen,
    },
    compactBody: {
        gap: 2,
    },
    compactValue: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.large,
        color: COLORS.brandText,
    },
    illustration: {
        width: 92,
        height: 92,
    },
    body: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    metricValue: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.display,
        color: COLORS.brandText,
        textAlign: 'center',
    },
    measureValue: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.brandText,
    },
    trendLine: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.light,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.brandText,
    },
    trendValue: {
        fontWeight: TYPOGRAPHY.weights.medium,
    },
    trendUp: {
        color: COLORS.positive,
    },
    trendDown: {
        color: COLORS.negative,
    },
    trendNeutral: {
        color: COLORS.neutral,
    },
    breakdownRow: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.regular,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        lineHeight: 16,
        color: COLORS.brandText,
        textAlign: 'center',
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.brandText,
        textAlign: 'center',
    },
})
