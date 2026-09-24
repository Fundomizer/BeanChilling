import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const formFieldStyles = StyleSheet.create({
    // Figma spaces label and input 26dp apart, fields 80dp on centre
    field: {
        gap: 6,
        marginBottom: 18,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.brandText,
    },
    // The format the field expects, in the user's words not the database's
    hint: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.menuLabel,
        marginTop: -2,
    },
    requiredMark: {
        color: COLORS.dangerInk,
    },
    error: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.dangerInk,
    },
});
