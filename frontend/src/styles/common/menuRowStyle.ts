import { StyleSheet } from 'react-native';
import { COLORS } from '../theme';

export const menuRowStyles = StyleSheet.create({
    row: {
        minHeight: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    text: {
        flex: 1,
    },
    pressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
})
