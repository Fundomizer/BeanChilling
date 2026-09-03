import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

/**
 * Figma frame 511:64 draws rows full-bleed at ~98dp tall, with a 65dp circular
 * badge inset 16dp and the text column starting at 98dp.
 */
export const listRowStyles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 98,
        paddingVertical: 12,
        paddingHorizontal: 16,
        gap: 16,
        backgroundColor: COLORS.listRow,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.listSeparator,
    },
    // Profile menu rows: white card, lighter rule, tighter height
    rowPlain: {
        minHeight: 58,
        paddingVertical: 4,
        backgroundColor: COLORS.menuCard,
        borderBottomColor: COLORS.menuSeparator,
        gap: 20,
    },
    leading: {
        width: 65,
        height: 65,
        borderRadius: 33,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Menu rows use a bare icon, not a badge, so the box is much smaller
    leadingPlain: {
        width: 32,
        height: 32,
        borderRadius: 0,
    },
    image: {
        width: 40,
        height: 40,
    },
    content: {
        flex: 1,
        gap: 3,
    },
    title: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.brandText,
    },
    body: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        lineHeight: 17,
        color: COLORS.brandText,
    },
    meta: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.mutedText,
    },
    unreadDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: COLORS.unreadDot,
        alignSelf: 'flex-start',
        marginTop: 18,
    },
})
