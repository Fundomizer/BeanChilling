import { StyleSheet } from 'react-native';
import { COLORS, TEXT_STYLES } from '../theme';

/**
 * The owner's tree page (Figma "TreeDetails"). The photo hero is the same as
 * the roaster's (styles/guest/guestTreeDetailsStyles.ts); these are the parts
 * only an owner sees: the QR card and Edit / Delete.
 */
export const treeDetailsScreenStyles = StyleSheet.create({
    qrRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        padding: 16,
    },
    qrText: {
        flex: 1,
        gap: 2,
    },
    qrId: {
        ...TEXT_STYLES.tagLarge,
        color: COLORS.rdText,
    },
    qrActions: {
        flexDirection: 'row',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.rdBorderSubtle,
    },
    qrAction: {
        flex: 1,
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    qrActionLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
    qrNotice: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        paddingHorizontal: 16,
        paddingBottom: 12,
    },
    // Parks the print-sized QR that Save QR captures far off-screen
    qrExportHost: {
        position: 'absolute',
        left: -10000,
        top: 0,
    },
    gpsValue: {
        ...TEXT_STYLES.tag,
        color: COLORS.rdPrimary,
    },
    deleteButton: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    deleteButtonLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.dangerInk,
    },
    deleteError: {
        ...TEXT_STYLES.body,
        color: COLORS.dangerInk,
        textAlign: 'center',
    },
})
