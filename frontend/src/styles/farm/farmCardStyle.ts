import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

/**
 * Three stacked sections separated by rules: the farm's identity, its figures,
 * then a tinted band holding the two buttons.
 */
export const farmCardStyles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        overflow: 'hidden',
        marginBottom: 16,
    },
    identity: {
        paddingHorizontal: SPACING.card.padding,
        paddingVertical: 14,
        gap: 4,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.cardDivider,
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
        paddingHorizontal: SPACING.card.padding,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.cardDivider,
    },
    stat: {
        flex: 1,
        gap: 2,
    },
    statValue: {
        fontFamily: TYPOGRAPHY.monoFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.medium,
        color: COLORS.brandText,
    },
    statLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xxSmall,
        letterSpacing: TYPOGRAPHY.tracking.wide,
        textTransform: 'uppercase',
        color: COLORS.sectionLabel,
    },
    // The buttons sit on their own tinted band at the foot of the card
    actions: {
        flexDirection: 'row',
        gap: 10,
        backgroundColor: COLORS.cardFooter,
        paddingHorizontal: SPACING.card.padding,
        paddingVertical: 12,
    },
    action: {
        flex: 1,
    },
})
