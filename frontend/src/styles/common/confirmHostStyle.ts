import { StyleSheet } from 'react-native';
import { COLORS, TEXT_STYLES } from '../theme';

/** The delete dialog (Figma "delete farm, confirm"). */
export const confirmHostStyles = StyleSheet.create({
    scrim: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 42,
        backgroundColor: 'rgba(31, 26, 23, 0.92)',
    },
    dialog: {
        padding: 24,
        gap: 16,
        borderRadius: 28,
        backgroundColor: COLORS.rdContainerHigh,
    },
    title: {
        ...TEXT_STYLES.titleLarge,
        fontWeight: '700',
        color: COLORS.rdText,
    },
    message: {
        ...TEXT_STYLES.body,
        fontSize: 15,
        lineHeight: 22,
        color: COLORS.rdTextSecondary,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 8,
    },
    cancel: {
        minHeight: 48,
        paddingHorizontal: 16,
        justifyContent: 'center',
    },
    cancelLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimaryContainer,
    },
    confirm: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 20,
        borderRadius: 24,
        backgroundColor: COLORS.dangerInk,
    },
    // The safe choice, filled, when emphasis is on cancelling (Sign out with changes waiting)
    keep: {
        minHeight: 48,
        justifyContent: 'center',
        paddingHorizontal: 16,
        borderRadius: 24,
        backgroundColor: COLORS.rdPrimary,
    },
    dangerText: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.dangerInk,
    },
    confirmLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimary,
    },
})
