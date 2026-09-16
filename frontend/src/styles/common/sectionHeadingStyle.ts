import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const sectionHeadingStyles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    title: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.h3,
        color: COLORS.brandText,
    },
    // Small-caps rule above a dashboard block
    label: {
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        letterSpacing: TYPOGRAPHY.tracking.wider,
        textTransform: 'uppercase',
        color: COLORS.sectionLabel,
    },
    action: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
        textDecorationLine: 'underline',
    },
})
