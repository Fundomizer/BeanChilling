import { StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';

export const listScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    list: {
        flexGrow: 1,
    },
    // Used by screens whose rows are inset cards rather than full-bleed bands
    listInset: {
        flexGrow: 1,
        paddingHorizontal: SPACING.screen.horizontal,
        paddingTop: 16,
        paddingBottom: 96,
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
