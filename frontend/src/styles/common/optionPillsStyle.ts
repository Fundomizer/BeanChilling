import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../theme';

export const optionPillsStyles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: 8,
    },
    pill: {
        flex: 1,
        height: 40,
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
