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
    // Each button starts from its own label's width (never less than these),
    // so the row wraps only when the labels really don't fit side by side
    cell: {
        flexGrow: 1,
        flexBasis: 'auto',
        minWidth: 130,
    },
    primary: {
        flexGrow: 2,
        minWidth: 170,
    },
})
