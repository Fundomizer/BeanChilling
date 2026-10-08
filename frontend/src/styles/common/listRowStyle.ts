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
    // Profile menu rows: no card of their own, just a rule between each. The
    // screen supplies the gutter, so the rule runs the width of the content.
    rowPlain: {
        minHeight: 72,
        paddingVertical: 14,
        paddingHorizontal: 0,
        backgroundColor: 'transparent',
        borderBottomColor: COLORS.cardBorder,
        gap: 18,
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
        paddingVertical: 12,
        paddingHorizontal: 14,
        gap: 10,
        // The marker and the time line up with the headline, not the middle of
        // the two-line text between them
        alignItems: 'flex-start',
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
        marginTop: 7,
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
    // The profile menu's second line is quieter than a banded row's body
    bodyPlain: {
        color: COLORS.mutedInk,
    },
    titleCompact: {
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    // The dashboard's second line: quieter than its headline, one line only
    bodyCompact: {
        color: COLORS.mutedInk,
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
