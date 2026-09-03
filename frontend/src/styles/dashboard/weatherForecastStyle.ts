import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const weatherForecastStyles = StyleSheet.create({
    strip: {
        gap: 8,
    },
    day: {
        minWidth: 54,
        alignItems: 'center',
        paddingVertical: 4,
        paddingHorizontal: 6,
        borderRadius: 8,
    },
    dayActive: {
        backgroundColor: COLORS.onWeatherPanel,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.small,
        color: COLORS.onWeatherPanelMuted,
    },
    labelActive: {
        color: COLORS.weatherPanel,
        fontWeight: TYPOGRAPHY.weights.bold,
    },
    range: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xxSmall,
        color: COLORS.onWeatherPanelMuted,
    },
})
