import { StyleSheet } from 'react-native';
import { CARD_SHADOW_SOFT, COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

// Smaller than a map pin so the key reads as a key, not as more trees
const BADGE_SIZE = 24;

export const mapLegendStyles = StyleSheet.create({
    card: {
        position: 'absolute',
        top: 12,
        left: 12,
        gap: 8,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.mapCanvas,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        ...CARD_SHADOW_SOFT,
    },
    heading: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.caption,
        fontWeight: TYPOGRAPHY.weights.bold,
        letterSpacing: 1,
        color: COLORS.mutedInk,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    badge: {
        width: BADGE_SIZE,
        height: BADGE_SIZE,
        borderRadius: BADGE_SIZE / 2,
    },
    badgeLetter: {
        fontSize: TYPOGRAPHY.sizes.caption,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.inkText,
    },
});
