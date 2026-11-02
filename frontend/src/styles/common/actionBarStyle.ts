import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, READABLE_COLUMN } from '../theme';

export const actionBarStyles = StyleSheet.create({
    // Runs edge to edge; the buttons keep to the readable column
    bar: {
        paddingTop: 12,
        paddingHorizontal: RD_SHAPE.gutter,
        backgroundColor: COLORS.rdSurface,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.rdBorderSubtle,
    },
    row: {
        ...READABLE_COLUMN,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    cell: {
        flexGrow: 1,
        flexBasis: 130,
    },
    cellStacked: {
        flexBasis: '100%',
    },
    primary: {
        flexGrow: 2,
        flexBasis: 170,
    },
})
