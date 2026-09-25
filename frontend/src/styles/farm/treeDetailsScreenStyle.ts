import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/**
 * A photo hero carrying its own badges, then a stack of cards down the page:
 * the QR row, the record's figures, its health pill and notes, and the
 * destructive action alone at the foot.
 */

/**
 * This screen's gutter. SPACING.screen.horizontal is 20, so the two disagree -
 * kept at 16 so the conversion does not re-inset every card on the screen. A
 * design owner should settle which width the app actually means.
 */
const GUTTER = 16;

/**
 * The badges, toggles and quiet buttons here all round at 14, a step the scale
 * does not carry: pillBorderRadius is 15 and would resize every one of them.
 */
const CHIP_RADIUS = 14;

export const treeDetailsScreenStyles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: COLORS.mapCanvas,
    },
    scrollContent: {
        paddingBottom: 32,
    },
    // Shared by the header's Edit and the QR row's Share. Same shape; they
    // differ only in ground, because one sits on the header and the other
    // inside an already-tinted card and has to stay legible against it.
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 7,
        paddingHorizontal: 12,
    },
    editButton: {
        backgroundColor: COLORS.tintedFill,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
    },
    shareButton: {
        backgroundColor: COLORS.mapCanvas,
        borderRadius: CHIP_RADIUS,
    },
    actionButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.inkText,
    },
    heroWrapper: {
        marginHorizontal: GUTTER,
        // Falls between softBorderRadius and cardBorderRadius. No token sits at
        // 18 and rounding either way would visibly reshape the photo.
        borderRadius: 18,
        overflow: 'hidden',
        height: 210,
    },
    heroImage: {
        width: '100%',
        height: '100%',
    },
    heroPlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: COLORS.imagePlaceholder,
    },
    // The species badge: one shape, tinted by what the tree is.
    typeBadge: {
        position: 'absolute',
        top: 12,
        left: 12,
        borderRadius: CHIP_RADIUS,
        paddingVertical: 5,
        paddingHorizontal: 12,
    },
    typeBadgeArabica: {
        backgroundColor: COLORS.arabicaGreen,
    },
    typeBadgeRobusta: {
        // COLORS.amber is documented as the Robusta tint and lands two units off
        // the literal this screen shipped with; adopted rather than kept apart,
        // since a second near-identical brown would be the real mistake.
        backgroundColor: COLORS.amber,
    },
    typeBadgeLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        color: COLORS.onTabBar,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        fontWeight: TYPOGRAPHY.weights.bold,
    },
    photoToggleRow: {
        position: 'absolute',
        bottom: 12,
        alignSelf: 'center',
        flexDirection: 'row',
        gap: 8,
    },
    // Tree / Leaf. The chosen one lifts off the photo on a solid ground; the
    // other stays on the scrim so the photo still reads through it.
    toggle: {
        borderRadius: CHIP_RADIUS,
        paddingVertical: 6,
        paddingHorizontal: 16,
    },
    toggleSelected: {
        backgroundColor: COLORS.menuCard,
    },
    toggleUnselected: {
        backgroundColor: COLORS.imageScrim,
    },
    toggleLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
    },
    toggleLabelSelected: {
        color: COLORS.inkText,
        fontWeight: TYPOGRAPHY.weights.bold,
    },
    toggleLabelUnselected: {
        color: COLORS.onTabBar,
        fontWeight: TYPOGRAPHY.weights.large,
    },
    // The QR is the tree's identity, so it gets the card to itself rather than
    // a 40dp thumbnail in a row: it is meant to be pointed at and scanned.
    qrCard: {
        backgroundColor: COLORS.mapCanvas,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        borderRadius: COMPONENT_STYLES.cardBorderRadius,
        marginHorizontal: GUTTER,
        marginTop: 16,
        overflow: 'hidden',
    },
    qrBody: {
        alignItems: 'center',
        paddingVertical: 20,
        paddingHorizontal: 16,
        gap: 12,
    },
    qrLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.caption,
        fontWeight: TYPOGRAPHY.weights.large,
        letterSpacing: TYPOGRAPHY.tracking.wide,
        textTransform: 'uppercase',
        color: COLORS.mutedInk,
    },
    qrFrame: {
        padding: 14,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        backgroundColor: COLORS.white,
    },
    qrValue: {
        fontFamily: TYPOGRAPHY.monoFamily,
        fontSize: TYPOGRAPHY.sizes.big,
        fontWeight: TYPOGRAPHY.weights.bold,
        letterSpacing: 1,
        color: COLORS.inkText,
    },
    qrCaption: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.mutedInk,
        textAlign: 'center',
    },
    // Two actions sharing one row, split by a hairline like the info rows
    qrActions: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: COLORS.cardBorder,
    },
    qrAction: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 16,
    },
    qrActionDivider: {
        width: 1,
        backgroundColor: COLORS.cardBorder,
    },
    qrActionLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.lead,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.arabicaGreen,
    },
    // Holds the print-sized QR that Save QR captures. Off-screen rather than
    // hidden: a view that isn't laid out has nothing to capture.
    qrExportHost: {
        position: 'absolute',
        left: -10000,
        top: 0,
    },
    qrNotice: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.mutedInk,
        textAlign: 'center',
        paddingHorizontal: 16,
        paddingBottom: 14,
    },
    infoCard: {
        backgroundColor: COLORS.mapCanvas,
        borderWidth: 1,
        // COLORS.cardBorder fills the same role two units away; adopted so the
        // record's outline matches every other card in the app.
        borderColor: COLORS.cardBorder,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        marginHorizontal: GUTTER,
        marginTop: 16,
        paddingHorizontal: 14,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.cardBorder,
    },
    // The last row drops the rule so the card does not close on a hairline.
    infoRowLast: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
    },
    infoLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.mutedInk,
    },
    infoValue: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.inkText,
    },
    // Coordinates are set in the mono face so the two figures stay in column.
    infoValueMonospace: {
        fontFamily: TYPOGRAPHY.monoFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.arabicaGreen,
    },
    sectionLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.mutedInk,
        marginHorizontal: GUTTER,
        marginTop: 18,
        marginBottom: 8,
    },
    healthBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        alignSelf: 'flex-start',
        backgroundColor: COLORS.healthSurface,
        borderRadius: CHIP_RADIUS,
        marginHorizontal: GUTTER,
        paddingVertical: 7,
        paddingHorizontal: 14,
    },
    // No colour here: the screen tints the dot and the label from the tree's
    // actual health, so a diseased tree cannot be drawn in the healthy green.
    healthBadgeLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.bold,
        textTransform: 'capitalize',
    },
    notesBox: {
        backgroundColor: COLORS.tintedFill,
        borderRadius: CHIP_RADIUS,
        marginHorizontal: GUTTER,
        padding: 14,
    },
    notesText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.mutedInk,
    },
    // Destructive, and tinted rather than solid so it does not shout from the
    // foot of the page.
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.dangerSurface,
        borderWidth: 1,
        borderColor: COLORS.dangerBorder,
        // A full pill. panelBorderRadius carries the same 24 but means a sheet,
        // and pillBorderRadius is 15, which would square this button off.
        borderRadius: 24,
        marginHorizontal: GUTTER,
        marginTop: 22,
        paddingVertical: 13,
    },
    deleteButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.dangerInk,
    },
});
