import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, READABLE_COLUMN } from '../theme';

/**
 * Shared by the roaster redesign's screens (Figma "Start · Coffee farms" and
 * the screens it opens): the page, its section labels, white cards and the
 * label | value fact rows inside them.
 */
export const roasterStyles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: COLORS.rdSurface,
    },
    body: {
        ...READABLE_COLUMN,
        padding: RD_SHAPE.gutter,
        gap: 16,
    },
    section: {
        gap: 8,
    },
    // A ledger block: facts on the page between hairline rules, no box
    ledger: {
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: COLORS.rdBorderSubtle,
    },
    ledgerPadded: {
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: COLORS.rdBorderSubtle,
        paddingVertical: 14,
    },
    sectionLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
    },
    // A card is for something you tap or the one highlighted figure: white
    // with a parchment hairline, no shadow
    card: {
        backgroundColor: COLORS.rdCard,
        borderRadius: RD_SHAPE.card,
        borderWidth: 1,
        borderColor: COLORS.rdBorderSubtle,
        overflow: 'hidden',
    },
    cardPadded: {
        backgroundColor: COLORS.rdCard,
        borderRadius: RD_SHAPE.card,
        borderWidth: 1,
        borderColor: COLORS.rdBorderSubtle,
        padding: 16,
        gap: 12,
    },
    factRow: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 56,
        paddingHorizontal: 16,
        paddingVertical: 8,
        gap: 12,
    },
    factRowRule: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.rdBorderSubtle,
    },
    factLabel: {
        ...TEXT_STYLES.body,
        // At least 112 so the values line up; wider under a large system font
        // so a label wraps between words ("GPS / coordinates"), not inside one
        minWidth: 112,
        maxWidth: '45%',
        flexShrink: 0,
        color: COLORS.rdTextSecondary,
    },
    factValue: {
        ...TEXT_STYLES.labelMedium,
        flex: 1,
        textAlign: 'right',
        color: COLORS.rdText,
    },
    factLink: {
        color: COLORS.rdPrimary,
        textDecorationLine: 'underline',
    },
    // 44 dp: the smallest comfortable tap target
    factTrailing: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: -8,
    },
    titleSmall: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdText,
    },
    bodySecondary: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    bodyText: {
        ...TEXT_STYLES.body,
        color: COLORS.rdText,
    },
    codeSuffix: {
        fontWeight: '400',
        color: COLORS.rdCodeGrey,
    },
    footer: {
        ...READABLE_COLUMN,
        paddingHorizontal: RD_SHAPE.gutter,
        paddingTop: 12,
        paddingBottom: 12,
        backgroundColor: COLORS.rdSurface,
    },
})
