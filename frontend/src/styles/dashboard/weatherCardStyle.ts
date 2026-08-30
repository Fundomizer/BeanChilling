import { StyleSheet } from 'react-native'
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme'

export const weatherCardStyles = StyleSheet.create({
    panel: {
        backgroundColor: COLORS.weatherPanel,
        borderRadius: COMPONENT_STYLES.panelBorderRadius,
        // Figma puts the panel at a 12dp gutter while the cards sit at ~24dp,
        // so the panel breaks out of the screen padding to stay 403dp wide.
        marginHorizontal: -8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 6,
    },
    // Loading and error share the panel's footprint so the layout doesn't jump
    statePanel: {
        minHeight: 226,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    stateText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.onWeatherPanel,
        textAlign: 'center',
    },
    retry: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.weatherSeries,
        textDecorationLine: 'underline',
    },
})
