import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** One card per waiting change, in the same inset-card style as the harvest records. */
export const pendingChangesStyles = StyleSheet.create({
    intro: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.cardMeta,
        marginBottom: 14,
    },
    card: {
        padding: 14,
        marginBottom: 12,
        gap: 6,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        backgroundColor: COLORS.cardSurface,
    },
    title: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.brandText,
    },
    meta: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.cardMeta,
    },
    status: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.inkText,
    },
    problem: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.dangerInk,
    },
    confirm: {
        gap: 10,
        marginTop: 4,
    },
    leafPhoto: {
        height: 140,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.imagePlaceholder,
    },
    actions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 4,
    },
    action: {
        flex: 1,
    },
});
