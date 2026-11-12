import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY, WIDE_COLUMN } from '../theme';

/** My farms (Figma "Farms · Farm Owner"). */
export const farmScreenStyles = StyleSheet.create({
    body: {
        ...WIDE_COLUMN,
        padding: RD_SHAPE.gutter,
        gap: 12,
        paddingBottom: 32,
    },
    // "Your farms" (Figma 579:1157)
    title: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 24,
        lineHeight: 32,
        color: COLORS.rdText,
    },
    subtitle: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdTextSecondary,
    },
})
