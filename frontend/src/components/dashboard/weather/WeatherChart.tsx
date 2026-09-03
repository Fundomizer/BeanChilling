import { useState } from 'react';
import { LayoutChangeEvent, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { WeatherPoint } from '../../../types/WeatherTypes';
import { COLORS } from '../../../styles/theme';
import { weatherChartStyles } from '../../../styles/dashboard/weatherChartStyle';

interface WeatherChartProps {
    points: WeatherPoint[];
}

const CHART_HEIGHT = 46

/**
 * Filled area chart for one weather series.
 *
 * Value labels and axis ticks are laid out as equal-width flex cells, and the
 * curve places its vertices at each cell's centre, so labels and peaks line up
 * without any absolute positioning maths.
 */
export default function WeatherChart({ points }: WeatherChartProps) {
    const [width, setWidth] = useState(0)

    function handleLayout(event: LayoutChangeEvent) {
        setWidth(event.nativeEvent.layout.width)
    }

    return (
        <View onLayout={handleLayout}>
            <View style={weatherChartStyles.row}>
                {points.map((point, index) => (
                    <Text key={`${point.label}-${index}`} style={weatherChartStyles.value}>
                        {Math.round(point.value)}
                    </Text>
                ))}
            </View>

            <Svg width="100%" height={CHART_HEIGHT}>
                {width > 0 && points.length > 1 && (
                    <>
                        <Path d={areaPath(points, width, CHART_HEIGHT)} fill={COLORS.weatherSeries} fillOpacity={0.9} />
                        <Path
                            d={linePath(points, width, CHART_HEIGHT)}
                            stroke={COLORS.weatherSeries}
                            strokeWidth={2}
                            fill="none"
                        />
                    </>
                )}
            </Svg>

            <View style={weatherChartStyles.row}>
                {points.map((point, index) => (
                    <Text key={`${point.label}-tick-${index}`} style={weatherChartStyles.tick}>
                        {point.label}
                    </Text>
                ))}
            </View>
        </View>
    )
}

/** Maps each point to the centre of its flex cell, inverted for screen space. */
function toCoordinates(points: WeatherPoint[], width: number, height: number) {
    const values = points.map((p) => p.value)
    const min = Math.min(...values)
    const max = Math.max(...values)
    // Flat series would divide by zero; give it a mid-height straight line.
    const span = max - min || 1
    const cell = width / points.length
    const inset = 6

    return points.map((point, index) => ({
        x: cell * index + cell / 2,
        y: inset + (1 - (point.value - min) / span) * (height - inset * 2),
    }))
}

function linePath(points: WeatherPoint[], width: number, height: number): string {
    const coords = toCoordinates(points, width, height)
    return coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(2)},${c.y.toFixed(2)}`).join(' ')
}

function areaPath(points: WeatherPoint[], width: number, height: number): string {
    const coords = toCoordinates(points, width, height)
    const first = coords[0]
    const last = coords[coords.length - 1]
    return `${linePath(points, width, height)} L${last.x.toFixed(2)},${height} L${first.x.toFixed(2)},${height} Z`
}
