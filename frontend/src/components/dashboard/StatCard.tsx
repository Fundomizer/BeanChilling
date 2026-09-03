import { Image, Text, View } from 'react-native';
import { DashboardStat, StatBody, TrendDirection } from '../../types/DashboardTypes';
import { resolveDashboardIcon } from '../../assets/dashboard';
import { statCardStyles } from '../../styles/dashboard/statCardStyle';

interface StatCardProps {
    stat: DashboardStat;
}

/**
 * A single dashboard tile.
 *
 * Owns no data of its own: everything it draws arrives in `stat`, so the
 * backend decides what a tile says. The three body shapes cover every tile in
 * both the farmer and the roaster dashboards.
 *
 * - metric    a single large figure          ("3", "20")
 * - measure   a figure with an optional trend ("1,250 kg", "+12% from last harvest")
 * - breakdown labelled rows                   ("Arabica: 250")
 */
export default function StatCard({ stat }: StatCardProps) {
    const icon = resolveDashboardIcon(stat.iconKey)

    return (
        <View style={statCardStyles.card}>
            {icon && <Image source={icon} style={statCardStyles.illustration} resizeMode="contain" />}

            <View style={statCardStyles.body}>
                <StatCardBody body={stat.body} />
            </View>

            <Text style={statCardStyles.label} numberOfLines={2}>
                {stat.label}
            </Text>
        </View>
    )
}

function StatCardBody({ body }: { body: StatBody }) {
    switch (body.kind) {
        case 'metric':
            return <Text style={statCardStyles.metricValue}>{body.value}</Text>

        case 'measure':
            return (
                <View>
                    <Text style={statCardStyles.measureValue}>{body.value}</Text>
                    {body.trend && (
                        <Text style={statCardStyles.trendLine}>
                            <Text style={[statCardStyles.trendValue, trendColour(body.trend.direction)]}>
                                {body.trend.value}
                            </Text>
                            {body.trend.caption ? ` ${body.trend.caption}` : ''}
                        </Text>
                    )}
                </View>
            )

        case 'breakdown':
            return (
                <View>
                    {body.rows.map((row) => (
                        <Text key={row.label} style={statCardStyles.breakdownRow}>
                            {row.label}: {row.value}
                        </Text>
                    ))}
                </View>
            )

        default:
            // Unknown body kind from a newer backend: render nothing rather
            // than crash the whole dashboard.
            return null
    }
}

function trendColour(direction: TrendDirection) {
    switch (direction) {
        case 'up':
            return statCardStyles.trendUp
        case 'down':
            return statCardStyles.trendDown
        default:
            return statCardStyles.trendNeutral
    }
}
