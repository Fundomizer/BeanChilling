import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const asyncStateStyles = StyleSheet.create({
    block: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 24,
    },
    message: {
        color: COLORS.brandText,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        textAlign: 'center',
    },
    retry: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.normal,
        textDecorationLine: 'underline',
        color: COLORS.brandText,
    },
})
