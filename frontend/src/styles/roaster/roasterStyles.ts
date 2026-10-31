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
    sectionLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
    },
    card: {
        backgroundColor: COLORS.rdCard,
        borderRadius: RD_SHAPE.card,
        overflow: 'hidden',
    },
    cardPadded: {
        backgroundColor: COLORS.rdCard,
        borderRadius: RD_SHAPE.card,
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
        width: 112,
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
    factTrailing: {
        width: 40,
        height: 40,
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
