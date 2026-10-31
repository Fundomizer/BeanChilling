import { StyleSheet } from 'react-native';
import { RD_SHAPE, WIDE_COLUMN } from '../theme';

/** My farms (Figma "Farms · Farm Owner"). */
export const farmScreenStyles = StyleSheet.create({
    body: {
        ...WIDE_COLUMN,
        padding: RD_SHAPE.gutter,
        gap: 12,
    },
})
