/**
 * Weather panel data contracts.
 *
 * The panel renders whatever the API provides: the metric tabs are keys into
 * `series`, and the forecast strip is a plain list. Nothing here is hard-coded,
 * and every field the UI draws comes from the backend.
 */

export type TemperatureUnit = 'C' | 'F'

/** Selectable series. Each is a tab in the weather panel. */
export type WeatherMetric = 'temperature' | 'precipitation' | 'wind'

export type WeatherPoint = {
    /** X-axis tick, e.g. "3 AM". */
    label: string
    value: number
}

export type ForecastDay = {
    /** e.g. "Sat". */
    label: string
    /** Key into the weather icon registry. */
    iconKey: string
    high: number
    low: number
}

export type WeatherCurrent = {
    temperature: number
    unit: TemperatureUnit
    /** e.g. "Light rain". */
    condition: string
    /** e.g. "Saturday". */
    dayLabel: string
    iconKey: string
    /** Percentage, 0-100. */
    precipitation: number
    /** Percentage, 0-100. */
    humidity: number
    windKph: number
}

export type WeatherSnapshot = {
    current: WeatherCurrent
    series: Partial<Record<WeatherMetric, WeatherPoint[]>>
    forecast: ForecastDay[]
}

// --- Wire format -----------------------------------------------------------

export type WeatherPointDto = {
    label: string
    value: number
}

export type ForecastDayDto = {
    label: string
    icon_key: string
    high: number
    low: number
}

export type WeatherCurrentDto = {
    temperature: number
    unit: TemperatureUnit
    condition: string
    day_label: string
    icon_key: string
    precipitation: number
    humidity: number
    wind_kph: number
}

export type WeatherSnapshotDto = {
    current: WeatherCurrentDto
    series: Partial<Record<WeatherMetric, WeatherPointDto[]>>
    forecast: ForecastDayDto[]
}
