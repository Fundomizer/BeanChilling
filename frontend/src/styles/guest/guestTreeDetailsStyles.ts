import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, READABLE_COLUMN } from '../theme';

/** The roaster's read-only tree page (Figma "TreeDetails · Roaster"). */
export const guestTreeDetailsStyles = StyleSheet.create({
    body: {
        ...READABLE_COLUMN,
        padding: RD_SHAPE.gutter,
        gap: 12,
    },
    hero: {
        height: 150,
        borderRadius: RD_SHAPE.card,
        overflow: 'hidden',
        backgroundColor: COLORS.rdContainerHigh,
    },
    heroPage: {
        height: '100%',
    },
    heroImage: {
        width: '100%',
        height: '100%',
    },
    heroPlaceholder: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    varietyBadge: {
        position: 'absolute',
        top: 12,
        left: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 4,
        paddingLeft: 4,
        paddingRight: 8,
        borderRadius: RD_SHAPE.chip,
    },
    varietyLetter: {
        width: 20,
        height: 20,
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
    },
    varietyLetterLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdOnPrimary,
    },
    varietyLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdText,
    },
    chips: {
        position: 'absolute',
        right: 12,
        bottom: 12,
        flexDirection: 'row',
        gap: 8,
    },
    chip: {
        height: 32,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 12,
        borderRadius: RD_SHAPE.chip,
    },
    chipSelected: {
        backgroundColor: COLORS.rdPrimaryContainer,
        paddingLeft: 8,
    },
    chipUnselected: {
        backgroundColor: COLORS.rdCard,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
    },
    chipLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdOnPrimaryContainer,
    },
    miniMap: {
        height: 140,
        backgroundColor: COLORS.rdContainerHigh,
    },
    caption: {
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
})
