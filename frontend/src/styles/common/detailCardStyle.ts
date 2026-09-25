import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** Records sit as inset cards with the label column half the width. */
export const detailCardStyles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        marginBottom: 12,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        backgroundColor: COLORS.cardSurface,
    },
    fields: {
        flex: 1,
        gap: 4,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    label: {
        width: '48%',
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.brandText,
    },
    badge: {
        alignSelf: 'flex-start',
        paddingVertical: 3,
        paddingHorizontal: 10,
        marginBottom: 4,
        borderRadius: COMPONENT_STYLES.pillBorderRadius,
        backgroundColor: COLORS.amber,
    },
    badgeProblem: {
        backgroundColor: COLORS.dangerInk,
    },
    badgeLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.caption,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.onTabBar,
    },
    value: {
        flex: 1,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.cardMeta,
    },
})
