import { useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { TemperatureUnit, WeatherMetric, WeatherSnapshot } from '../../../types/WeatherTypes'
import WeatherSummary from './WeatherSummary'
import WeatherTabs from './WeatherTabs'
import WeatherChart from './WeatherChart'
import WeatherForecast from './WeatherForecast'
import { COLORS } from '../../../styles/theme'
import { weatherCardStyles } from '../../../styles/dashboard/weatherCardStyle'

type WeatherCardProps = {
    data: WeatherSnapshot | null
    loading?: boolean
    error?: string | null
    onRetry?: () => void
}

const METRIC_ORDER: WeatherMetric[] = ['temperature', 'precipitation', 'wind']

/**
 * The weather panel.
 *
 * Draws only what the API supplies. Tabs are derived from which series came
 * back, so a backend that sends temperature alone renders one tab rather than
 * three broken ones. Handles its own loading, error and empty states so the
 * screen never has to.
 */
export default function WeatherCard({ data, loading = false, error = null, onRetry }: WeatherCardProps) {
    const [unit, setUnit] = useState<TemperatureUnit>('C')
    const [metric, setMetric] = useState<WeatherMetric | null>(null)

    // Only offer tabs for series the backend actually returned.
    const availableMetrics = useMemo(
        () => METRIC_ORDER.filter((key) => (data?.series?.[key]?.length ?? 0) > 0),
        [data],
    )

    const activeMetric = metric && availableMetrics.includes(metric) ? metric : availableMetrics[0]
    const points = activeMetric ? data?.series?.[activeMetric] ?? [] : []

    if (loading) {
        return (
            <View style={[weatherCardStyles.panel, weatherCardStyles.statePanel]}>
                <ActivityIndicator color={COLORS.onWeatherPanel} />
            </View>
        )
    }

    if (error || !data) {
        return (
            <View style={[weatherCardStyles.panel, weatherCardStyles.statePanel]}>
                <Text style={weatherCardStyles.stateText}>{error ?? 'Weather unavailable'}</Text>
                {onRetry && (
                    <Pressable onPress={onRetry} hitSlop={8} accessibilityRole="button">
                        <Text style={weatherCardStyles.retry}>Try again</Text>
                    </Pressable>
                )}
            </View>
        )
    }

    return (
        <View style={weatherCardStyles.panel}>
            <WeatherSummary current={data.current} unit={unit} onChangeUnit={setUnit} />

            {availableMetrics.length > 0 && activeMetric && (
                <WeatherTabs metrics={availableMetrics} active={activeMetric} onChange={setMetric} />
            )}

            {points.length > 1 && <WeatherChart points={points} />}

            {data.forecast.length > 0 && <WeatherForecast days={data.forecast} />}
        </View>
    )
}
