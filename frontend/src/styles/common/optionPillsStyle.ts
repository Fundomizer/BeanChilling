import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../theme';

export const optionPillsStyles = StyleSheet.create({
    // Wraps onto a second row when the labels don't fit (a narrow phone, a large font size)
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    // Sized by its label (at least 88dp) and grown to fill the row: a fixed
    // 88dp basis broke "Washed" into "Washe/d" at font size 2.0 (QA 2026-11-09, U7).
    pill: {
        flexGrow: 1,
        flexBasis: 'auto',
        minWidth: 88,
        paddingHorizontal: 16,
        minHeight: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: RD_SHAPE.chip,
    },
    pillSelected: {
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    pillUnselected: {
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
    },
    label: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdOnPrimaryContainer,
    },
})
