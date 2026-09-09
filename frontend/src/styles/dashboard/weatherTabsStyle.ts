import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const weatherTabsStyles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        gap: 16,
    },
    tab: {
        paddingBottom: 4,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    tabActive: {
        borderBottomColor: COLORS.weatherSeries,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.onWeatherPanelMuted,
    },
    labelActive: {
        color: COLORS.onWeatherPanel,
    },
})
