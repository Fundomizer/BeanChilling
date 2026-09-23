import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

/**
 * The row of pills a form uses to pick one value from a short list.
 *
 * Values match the variety pills AddTreeSheet already draws, so a tree looks
 * the same whether it is being created on the map or edited afterwards.
 */
export const optionPillsStyles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: 10,
    },
    pill: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pillUnselected: {
        backgroundColor: COLORS.tintedFill,
    },
    labelSelected: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.onTabBar,
    },
    labelUnselected: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.unpickedOption,
    },
});
