import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const chipInputStyles = StyleSheet.create({
    box: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        // The same outlined field as AppTextInput: 56dp, 12dp corners, card fill
        minHeight: 56,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdCard,
    },
    entries: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6,
        paddingVertical: 6,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 3,
        paddingHorizontal: 8,
        borderRadius: 6,
        backgroundColor: COLORS.chipSurface,
    },
    chipLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.chipText,
    },
    // Grows to fill whatever the chips leave, so it never wraps alone
    input: {
        flex: 1,
        minWidth: 80,
        padding: 0,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.rdText,
    },
})
