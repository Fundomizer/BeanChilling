import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const harvestSummaryStyles = StyleSheet.create({
    row: {
        gap: 6,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.cardDivider,
    },
    topLine: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
    },
    period: {
        flex: 1,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
    },
    total: {
        fontFamily: TYPOGRAPHY.monoFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.accentGreen,
    },
    detailLine: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    chip: {
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: 6,
        backgroundColor: COLORS.chipMutedSurface,
    },
    chipLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.medium,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.accentGreen,
    },
    method: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.cardMeta,
    },
})
