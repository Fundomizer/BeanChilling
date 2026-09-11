import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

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
    // Farm rows: rounded card floating on the canvas rather than a full-bleed band
    rowCard: {
        minHeight: 76,
        marginHorizontal: 16,
        marginBottom: 12,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        borderBottomWidth: 0,
        gap: 12,
    },
    // Dashboard activity rows: short, no band, stacked inside one card
    rowCompact: {
        minHeight: 46,
        paddingVertical: 10,
        paddingHorizontal: 14,
        gap: 10,
        backgroundColor: 'transparent',
        borderBottomColor: COLORS.menuSeparator,
    },
    leading: {
        width: 65,
        height: 65,
        borderRadius: 33,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Photo thumbnails read better squared off than circled
    leadingSquare: {
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: COLORS.listSeparator,
    },
    // Menu rows use a bare icon, not a badge, so the box is much smaller
    leadingPlain: {
        width: 32,
        height: 32,
        borderRadius: 0,
    },
    // A small filled status marker; badgeColor supplies the fill
    leadingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    image: {
        width: 40,
        height: 40,
    },
    // Fills the whole leading box rather than sitting inside it
    thumbnail: {
        width: '100%',
        height: '100%',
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
    titleCompact: {
        fontWeight: TYPOGRAPHY.weights.regular,
        fontSize: TYPOGRAPHY.sizes.normal,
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
