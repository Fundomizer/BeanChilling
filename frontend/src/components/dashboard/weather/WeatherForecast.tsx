import { ScrollView, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { ForecastDay } from '../../../types/WeatherTypes';
import { resolveWeatherIcon } from '../../../assets/weatherIcons';
import { COLORS } from '../../../styles/theme';
import { weatherForecastStyles } from '../../../styles/dashboard/weatherForecastStyle';

interface WeatherForecastProps {
    days: ForecastDay[];
    /** Index of the highlighted day. Defaults to the first entry. */
    activeIndex?: number;
}

/** Horizontal strip of upcoming days. Scrolls when more days than fit arrive. */
export default function WeatherForecast({ days, activeIndex = 0 }: WeatherForecastProps) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={weatherForecastStyles.strip}
        >
            {days.map((day, index) => {
                const isActive = index === activeIndex
                return (
                    <View
                        key={`${day.label}-${index}`}
                        style={[weatherForecastStyles.day, isActive && weatherForecastStyles.dayActive]}
                    >
                        <Text style={[weatherForecastStyles.label, isActive && weatherForecastStyles.labelActive]}>
                            {day.label}
                        </Text>
                        <MaterialDesignIcons
                            name={resolveWeatherIcon(day.iconKey) as never}
                            size={24}
                            color={isActive ? COLORS.weatherPanel : COLORS.onWeatherPanel}
                        />
                        <Text style={[weatherForecastStyles.range, isActive && weatherForecastStyles.labelActive]}>
                            {Math.round(day.high)}° {Math.round(day.low)}°
                        </Text>
                    </View>
                )
            })}
        </ScrollView>
    )
}
