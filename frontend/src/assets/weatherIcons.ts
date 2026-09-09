/**
 * Weather condition icons.
 *
 * These come from the Material Design Icons font that ships with
 * `@react-native-vector-icons/material-design-icons`, so no image assets are
 * needed. The backend sends a stable `icon_key`; this maps it to a glyph name.
 */
export const WEATHER_ICONS = {
    clear: 'weather-sunny',
    partlyCloudy: 'weather-partly-cloudy',
    cloudy: 'weather-cloudy',
    lightRain: 'weather-rainy',
    rain: 'weather-pouring',
    thunderstorm: 'weather-lightning-rainy',
    fog: 'weather-fog',
    windy: 'weather-windy',
} as const

export type WeatherIconKey = keyof typeof WEATHER_ICONS

/** Falls back to a neutral cloud so an unmapped condition still renders. */
export function resolveWeatherIcon(key: string): string {
    return WEATHER_ICONS[key as WeatherIconKey] ?? WEATHER_ICONS.cloudy
}
