import { Pressable, Text, View } from 'react-native';
import { WeatherMetric } from '../../../types/WeatherTypes';
import { weatherTabsStyles } from '../../../styles/dashboard/weatherTabsStyle';

interface WeatherTabsProps {
    /** Only the metrics the API actually returned a series for. */
    metrics: WeatherMetric[];
    active: WeatherMetric;
    onChange: (metric: WeatherMetric) => void;
}

const METRIC_LABELS: Record<WeatherMetric, string> = {
    temperature: 'Temperature',
    precipitation: 'Precipitation',
    wind: 'Wind',
}

/** Underlined selector that switches which series the chart draws. */
export default function WeatherTabs({ metrics, active, onChange }: WeatherTabsProps) {
    return (
        <View style={weatherTabsStyles.container}>
            {metrics.map((metric) => {
                const isActive = metric === active
                return (
                    <Pressable
                        key={metric}
                        onPress={() => onChange(metric)}
                        style={[weatherTabsStyles.tab, isActive && weatherTabsStyles.tabActive]}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isActive }}
                    >
                        <Text style={[weatherTabsStyles.label, isActive && weatherTabsStyles.labelActive]}>
                            {METRIC_LABELS[metric]}
                        </Text>
                    </Pressable>
                )
            })}
        </View>
    )
}
