import { StyleSheet } from 'react-native';
import { SPACING } from '../theme';

export const statGridStyles = StyleSheet.create({
    grid: {
        gap: SPACING.grid.rowGap,
    },
    row: {
        flexDirection: 'row',
        gap: SPACING.grid.gutter,
        alignItems: 'stretch',
    },
    // Keeps a lone tile in the last row at half width instead of full width
    filler: {
        flex: 1,
    },
})
