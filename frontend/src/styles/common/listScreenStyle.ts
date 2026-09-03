import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const listScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    list: {
        flexGrow: 1,
    },
    // Figma centres this well below the last row
    footer: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.endOfList,
        textAlign: 'center',
        paddingTop: 210,
    },
})
