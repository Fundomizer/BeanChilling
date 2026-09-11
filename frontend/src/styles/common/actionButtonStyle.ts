import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** The designs draw these 46dp tall, full width inside the form gutter. */
export const actionButtonStyles = StyleSheet.create({
    button: {
        height: 46,
        borderRadius: COMPONENT_STYLES.buttonBorderRadius,
        backgroundColor: COLORS.accentColor,
        alignItems: 'center',
        justifyContent: 'center',
    },
    danger: {
        backgroundColor: COLORS.negative,
    },
    inactive: {
        opacity: 0.6,
    },
    pressed: {
        opacity: 0.85,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: '#FFFFFF',
    },
})
