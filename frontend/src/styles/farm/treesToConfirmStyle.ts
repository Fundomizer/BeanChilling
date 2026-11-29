import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, WIDE_COLUMN } from '../theme';

/** Trees to confirm (Figma 667:1751). */
export const treesToConfirmStyles = StyleSheet.create({
    body: {
        ...WIDE_COLUMN,
        paddingHorizontal: 20,
        paddingBottom: 32,
        gap: 12,
    },
    intro: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    chips: {
        gap: 8,
    },
    chip: {
        height: 36,
        paddingHorizontal: 12,
        justifyContent: 'center',
        borderRadius: RD_SHAPE.pill,
        borderWidth: 1,
        borderColor: COLORS.rdBorderSubtle,
        backgroundColor: COLORS.rdCard,
    },
    chipSelected: {
        borderColor: COLORS.rdPrimary,
        backgroundColor: COLORS.rdPrimary,
    },
    chipLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdText,
    },
    chipLabelSelected: {
        color: COLORS.rdOnPrimary,
    },
    sortNote: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    sortLabel: {
        ...TEXT_STYLES.body,
        fontSize: 13,
        lineHeight: 17,
        color: COLORS.rdTextSecondary,
    },
    group: {
        borderRadius: RD_SHAPE.card,
        borderWidth: 1,
        borderColor: COLORS.rdBorderSubtle,
        backgroundColor: COLORS.rdCard,
        overflow: 'hidden',
    },
    groupHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 8,
        paddingTop: 12,
        paddingBottom: 4,
        paddingHorizontal: 12,
    },
    groupName: {
        ...TEXT_STYLES.labelMedium,
        flexShrink: 1,
        color: COLORS.rdText,
    },
    groupCount: {
        ...TEXT_STYLES.body,
        fontSize: 13,
        lineHeight: 20,
        color: COLORS.rdTextSecondary,
    },
    // Empty state (Figma 667:2859)
    empty: {
        alignItems: 'center',
        gap: 12,
        paddingTop: 48,
    },
    emptyTitle: {
        ...TEXT_STYLES.titleLarge,
        color: COLORS.rdText,
        textAlign: 'center',
    },
    emptyDetail: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        textAlign: 'center',
    },
    snackbar: {
        backgroundColor: COLORS.rdSurfaceInverse,
    },
})
