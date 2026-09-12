import { StyleSheet } from 'react-native';
import { CARD_SHADOW_SOFT, COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** The designs draw these 46dp tall, full width inside the form gutter. */
export const actionButtonStyles = StyleSheet.create({
    button: {
        height: 46,
        borderRadius: COMPONENT_STYLES.buttonBorderRadius,
        backgroundColor: COLORS.accentColor,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Dashboard quick action: a card, not a bar, so the fixed height is unset
    tile: {
        height: undefined,
        flex: 1,
        paddingVertical: 20,
        borderRadius: COMPONENT_STYLES.cardBorderRadius,
        backgroundColor: COLORS.surface,
        ...CARD_SHADOW_SOFT,
    },
    accent: {
        backgroundColor: COLORS.accentGreen,
    },
    danger: {
        backgroundColor: COLORS.negative,
    },
    inactive: {
        opacity: 0.6,
    },
    pressed: {
        opacity: 0.85,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    contentTile: {
        flexDirection: 'column',
        gap: 8,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.onTabBar,
    },
    tileLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
    },
    // Read by the component for the glyph colour only
    tileGlyph: {
        color: COLORS.accentGreen,
    },
})
