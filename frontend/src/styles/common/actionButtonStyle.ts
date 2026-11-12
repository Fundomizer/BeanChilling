import { StyleSheet } from 'react-native';
import { CARD_SHADOW_SOFT, COLORS, COMPONENT_STYLES, TEXT_STYLES, TYPOGRAPHY } from '../theme';

/** The designs draw these 46dp tall, full width inside the form gutter. */
export const actionButtonStyles = StyleSheet.create({
    button: {
        minHeight: 46,
        // The redesign softens every button well past the 5dp the auth screens
        // use, so this is set here rather than on the shared token.
        borderRadius: 16,
        // Only shows on buttons that size to their label, such as the floating
        // Add Farm action; the full-width ones are unaffected.
        paddingHorizontal: 20,
        backgroundColor: COLORS.accentColor,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Dashboard quick action: a card, not a bar, so the fixed height is unset
    // A quick action is a filled card, not a white one: it is the brightest
    // thing on the dashboard because it is the one thing to tap
    tile: {
        height: undefined,
        flex: 1,
        paddingVertical: 18,
        paddingHorizontal: 16,
        borderRadius: COMPONENT_STYLES.cardBorderRadius,
        ...CARD_SHADOW_SOFT,
    },
    harvest: {
        backgroundColor: COLORS.amber,
    },
    accent: {
        backgroundColor: COLORS.accentGreen,
    },
    // Fully rounded: half the height, so the ends are true semicircles
    pill: {
        borderRadius: 23,
    },
    // The quiet companion to a primary action, e.g. Cancel beside Confirm
    quiet: {
        backgroundColor: COLORS.tintedFill,
    },
    outline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
    },
    danger: {
        backgroundColor: COLORS.negative,
    },
    inactive: {
        opacity: COMPONENT_STYLES.disabledOpacity,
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
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    // The glyph sits in a lifted square so it reads against the filled card
    tileGlyphChip: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: COLORS.headerControl,
        alignItems: 'center',
        justifyContent: 'center',
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.onTabBar,
    },
    // White, because a tile is a filled card
    tileLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.lead,
        color: COLORS.onTabBar,
    },
    // Dark, for the tones that sit on pale ground (outline, quiet)
    quietLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.brandText,
    },
    // Read by the component for the glyph colour only
    tileGlyph: {
        color: COLORS.onTabBar,
    },
    // Roaster redesign pills
    brand: {
        backgroundColor: COLORS.rdPrimary,
    },
    tonal: {
        backgroundColor: COLORS.rdPrimaryContainer,
        paddingHorizontal: 16,
    },
    brandOutline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        paddingHorizontal: 16,
    },
    brandLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimary,
    },
    tonalLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdOnPrimaryContainer,
    },
    brandOutlineLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
    dangerOutline: {
        backgroundColor: COLORS.rdCard,
        borderWidth: 1,
        borderColor: COLORS.rdHarvest,
        paddingHorizontal: 16,
    },
    dangerOutlineLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdHarvest,
    },
})
