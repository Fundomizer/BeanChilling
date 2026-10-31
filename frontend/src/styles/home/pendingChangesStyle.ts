import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, READABLE_COLUMN } from '../theme';

/** Pending changes (Figma "PendingChanges · Offline"). */
export const pendingChangesStyles = StyleSheet.create({
    list: {
        ...READABLE_COLUMN,
        padding: RD_SHAPE.gutter,
        paddingTop: 4,
        gap: 12,
    },
    intro: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    empty: {
        ...TEXT_STYLES.bodyLarge,
        color: COLORS.rdTextSecondary,
        textAlign: 'center',
        paddingVertical: 32,
    },
    card: {
        padding: 16,
        gap: 4,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
    },
    title: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdText,
    },
    meta: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    status: {
        ...TEXT_STYLES.body,
        color: COLORS.rdText,
    },
    problem: {
        ...TEXT_STYLES.body,
        color: COLORS.dangerInk,
    },
    confirm: {
        gap: 8,
        marginTop: 8,
    },
    leafPhoto: {
        height: 56,
        borderRadius: 12,
        backgroundColor: COLORS.rdContainerHigh,
    },
    choiceRow: {
        flexDirection: 'row',
        gap: 8,
    },
    choice: {
        flex: 1,
        minHeight: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: RD_SHAPE.chip,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
    },
    choiceSelected: {
        borderWidth: 0,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    choiceLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdOnPrimaryContainer,
    },
    actions: {
        gap: 8,
        marginTop: 8,
    },
})
