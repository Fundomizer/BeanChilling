import { Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { TemperatureUnit, WeatherCurrent } from '../../../types/WeatherTypes';
import { resolveWeatherIcon } from '../../../assets/weatherIcons';
import { COLORS } from '../../../styles/theme';
import { weatherSummaryStyles } from '../../../styles/dashboard/weatherSummaryStyle';

interface WeatherSummaryProps {
    current: WeatherCurrent;
    unit: TemperatureUnit;
    onChangeUnit: (unit: TemperatureUnit) => void;
}

/** Converts from whatever unit the API reported into the one on screen. */
function displayTemperature(value: number, from: TemperatureUnit, to: TemperatureUnit): number {
    if (from === to) return Math.round(value)
    return to === 'F' ? Math.round(value * 9 / 5 + 32) : Math.round((value - 32) * 5 / 9)
}

/** Top row of the weather panel: current conditions and the unit toggle. */
export default function WeatherSummary({ current, unit, onChangeUnit }: WeatherSummaryProps) {
    const temperature = displayTemperature(current.temperature, current.unit, unit)

    return (
        <View style={weatherSummaryStyles.container}>
            <View style={weatherSummaryStyles.readingGroup}>
                <MaterialDesignIcons
                    name={resolveWeatherIcon(current.iconKey) as never}
                    size={44}
                    color={COLORS.onWeatherPanel}
                />
                <Text style={weatherSummaryStyles.temperature}>{temperature}</Text>

                <View style={weatherSummaryStyles.unitGroup}>
                    {(['C', 'F'] as TemperatureUnit[]).map((option) => (
                        <Pressable key={option} onPress={() => onChangeUnit(option)} hitSlop={8}>
                            <Text
                                style={[
                                    weatherSummaryStyles.unit,
                                    option === unit && weatherSummaryStyles.unitActive,
                                ]}
                            >
                                °{option}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            </View>

            <View style={weatherSummaryStyles.detailGroup}>
                <Text style={weatherSummaryStyles.detail}>Precipitation: {current.precipitation}%</Text>
                <Text style={weatherSummaryStyles.detail}>Humidity: {current.humidity}%</Text>
                <Text style={weatherSummaryStyles.detail}>Wind: {current.windKph} km/h</Text>
            </View>

            <View style={weatherSummaryStyles.conditionGroup}>
                <Text style={weatherSummaryStyles.conditionTitle}>Weather</Text>
                <Text style={weatherSummaryStyles.conditionDetail}>{current.dayLabel}</Text>
                <Text style={weatherSummaryStyles.conditionDetail}>{current.condition}</Text>
            </View>
        </View>
    )
}
