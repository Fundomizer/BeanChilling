import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const weatherChartStyles = StyleSheet.create({
    row: {
        flexDirection: 'row',
    },
    value: {
        flex: 1,
        textAlign: 'center',
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xxSmall,
        lineHeight: 12,
        color: COLORS.onWeatherPanel,
    },
    tick: {
        flex: 1,
        textAlign: 'center',
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xxSmall,
        lineHeight: 12,
        color: COLORS.onWeatherPanelMuted,
    },
})
