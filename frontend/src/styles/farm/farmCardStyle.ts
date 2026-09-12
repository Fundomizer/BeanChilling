import { StyleSheet } from 'react-native';
import { CARD_SHADOW_SOFT, COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

export const farmCardStyles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: COMPONENT_STYLES.cardBorderRadius,
        padding: SPACING.card.padding,
        marginBottom: 16,
        gap: 6,
        ...CARD_SHADOW_SOFT,
    },
    name: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.medium,
        color: COLORS.brandText,
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    location: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.cardMeta,
    },
    // Four figures across, each column sharing the width evenly
    statRow: {
        flexDirection: 'row',
        marginTop: 10,
        marginBottom: 14,
    },
    stat: {
        flex: 1,
        gap: 2,
    },
    statValue: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.brandText,
    },
    statLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xxSmall,
        letterSpacing: TYPOGRAPHY.tracking.wide,
        textTransform: 'uppercase',
        color: COLORS.sectionLabel,
    },
    actions: {
        flexDirection: 'row',
        gap: 10,
    },
    action: {
        flex: 1,
    },
})
