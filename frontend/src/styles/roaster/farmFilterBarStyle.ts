import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../theme';

export const farmFilterBarStyles = StyleSheet.create({
    bar: {
        gap: 8,
    },
    search: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
    },
    searchInput: {
        ...TEXT_STYLES.bodyLarge,
        flex: 1,
        paddingVertical: 10,
        color: COLORS.rdText,
    },
    chips: {
        gap: 8,
        paddingVertical: 2,
    },
    chip: {
        minHeight: 40,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        borderRadius: RD_SHAPE.chip,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdCard,
    },
    chipSelected: {
        borderColor: COLORS.rdPrimaryContainer,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    chipPressed: {
        opacity: 0.7,
    },
    // The month picker, sized like the chips beside it
    month: {
        width: 210,
        // The shared dropdown fills its row; in a row of chips it mustn't
        minWidth: 0,
        minHeight: 40,
        height: 40,
        paddingVertical: 0,
        borderRadius: RD_SHAPE.chip,
    },
    monthSelected: {
        borderColor: COLORS.rdPrimaryContainer,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    chipLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdText,
    },
})
