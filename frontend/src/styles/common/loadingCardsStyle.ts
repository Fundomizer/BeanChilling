import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, READABLE_COLUMN } from '../theme';

export const loadingCardsStyles = StyleSheet.create({
    // In the screen gutter, so it lines up with the cards it stands in for
    stack: {
        ...READABLE_COLUMN,
        gap: 12,
        paddingVertical: 8,
        paddingHorizontal: RD_SHAPE.gutter,
    },
    card: {
        gap: 10,
        padding: 16,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
    },
    line: {
        height: 12,
        borderRadius: 6,
        backgroundColor: COLORS.rdContainerHigh,
    },
    lineTitle: {
        height: 18,
        width: '60%',
    },
    lineShort: {
        width: '40%',
    },
})
