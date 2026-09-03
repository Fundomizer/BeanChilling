import { getJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import weatherFixture from './__fixtures__/weather.json';
import {
    ForecastDayDto,
    WeatherSnapshot,
    WeatherSnapshotDto,
} from '../../types/WeatherTypes';
/**
 * Fetches the weather snapshot shown on the dashboard.
 *
 * Kept server-side rather than calling a weather provider from the app so the
 * provider's API key never ships in the bundle.
 */
export async function getWeather(signal?: AbortSignal): Promise<WeatherSnapshot> {
    // While the endpoint is being built, serve the sample response instead.
    // See __fixtures__/README.md — the fixture is the contract.
    const dto = USE_MOCK_DATA
        ? (weatherFixture as WeatherSnapshotDto)
        : await getJson<WeatherSnapshotDto>('/api/weather', signal)

    return {
        current: {
            temperature: dto.current.temperature,
            unit: dto.current.unit,
            condition: dto.current.condition,
            dayLabel: dto.current.day_label,
            iconKey: dto.current.icon_key,
            precipitation: dto.current.precipitation,
            humidity: dto.current.humidity,
            windKph: dto.current.wind_kph,
        },
        series: dto.series ?? {},
        forecast: (dto.forecast ?? []).map(toForecastDay),
    }
}

function toForecastDay(dto: ForecastDayDto) {
    return {
        label: dto.label,
        iconKey: dto.icon_key,
        high: dto.high,
        low: dto.low,
    }
}
