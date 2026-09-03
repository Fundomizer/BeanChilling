import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const weatherSummaryStyles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    readingGroup: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    temperature: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.regular,
        fontSize: TYPOGRAPHY.sizes.xLarge,
        color: COLORS.onWeatherPanel,
        marginLeft: 4,
    },
    unitGroup: {
        flexDirection: 'row',
        marginLeft: 2,
        gap: 2,
    },
    unit: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.small,
        color: COLORS.onWeatherPanelMuted,
    },
    unitActive: {
        color: COLORS.onWeatherPanel,
        fontWeight: TYPOGRAPHY.weights.bold,
    },
    detailGroup: {
        flex: 1,
        paddingLeft: 12,
        paddingTop: 4,
    },
    detail: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.small,
        color: COLORS.onWeatherPanelMuted,
    },
    conditionGroup: {
        alignItems: 'flex-end',
    },
    conditionTitle: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.medium,
        color: COLORS.onWeatherPanel,
    },
    conditionDetail: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.small,
        color: COLORS.onWeatherPanelMuted,
    },
})
