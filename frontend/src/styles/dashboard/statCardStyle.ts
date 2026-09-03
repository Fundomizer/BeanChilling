import { StyleSheet } from 'react-native';
import { CARD_SHADOW, COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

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
