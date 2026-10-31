import { StyleSheet } from 'react-native';
import { COLORS, TEXT_STYLES } from '../theme';

/** Add farm / Edit farm (Figma "FarmForm · Add Farm / My Farm (edit)"). */
export const farmFormStyles = StyleSheet.create({
    // The location reads as a field, but it is set from the GPS or the map
    locationField: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdContainerHigh,
    },
    // A tappable field that opens a picker (the harvest date): white like a text input
    pickerField: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdCard,
    },
    fieldInvalid: {
        borderWidth: 2,
        borderColor: COLORS.dangerInk,
    },
    locationValue: {
        ...TEXT_STYLES.bodyLarge,
        color: COLORS.rdText,
    },
    locationPlaceholder: {
        ...TEXT_STYLES.bodyLarge,
        color: COLORS.rdTextSecondary,
    },
    // Edit farm: room on the right of the name for its code
    nameWithCode: {
        paddingRight: 96,
    },
    codeSuffix: {
        ...TEXT_STYLES.bodyLarge,
        position: 'absolute',
        right: 16,
        top: 16,
        color: COLORS.rdCodeGrey,
    },
    link: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
    consentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    consentText: {
        ...TEXT_STYLES.bodyLarge,
        flex: 1,
        color: COLORS.rdText,
    },
    consentStrong: {
        fontWeight: '700',
    },
    deleteButton: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    deleteLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.dangerInk,
    },
})
