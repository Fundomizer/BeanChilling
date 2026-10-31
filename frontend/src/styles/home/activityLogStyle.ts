import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, READABLE_COLUMN } from '../theme';

export const activityLogStyles = StyleSheet.create({
    body: {
        ...READABLE_COLUMN,
        padding: RD_SHAPE.gutter,
        gap: 24,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 16,
        padding: 16,
    },
    text: {
        flex: 1,
        gap: 2,
    },
    time: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
    },
    caughtUp: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        textAlign: 'center',
        paddingVertical: 24,
    },
})
