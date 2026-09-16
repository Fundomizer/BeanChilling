import { Image, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { DashboardStat, StatBody, TrendDirection } from '../../types/DashboardTypes';
import { resolveDashboardIcon } from '../../assets/dashboard';
import { resolveStatGlyph } from '../../assets/dashboardGlyphs';
import { statCardStyles } from '../../styles/dashboard/statCardStyle';

interface StatCardProps {
    stat: DashboardStat;
    /**
     * illustrated is the tall tile with a PNG, still used by the roaster
     * dashboard; compact is the short tile the redesigned farmer dashboard
     * shows four of, with a small glyph in the corner.
     */
    variant?: 'illustrated' | 'compact';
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
export default function StatCard({ stat, variant = 'illustrated' }: StatCardProps) {
    if (variant === 'compact') return <CompactStatCard stat={stat} />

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

/**
 * The short tile: label and glyph on one line, then the figure and its trend.
 *
 * Reads the same DashboardStat as the illustrated tile, so the backend sends
 * one shape and each dashboard picks how to draw it.
 */
function CompactStatCard({ stat }: StatCardProps) {
    return (
        <View style={[statCardStyles.card, statCardStyles.cardCompact]}>
            <View style={statCardStyles.compactTop}>
                <Text style={statCardStyles.compactLabel} numberOfLines={1}>
                    {stat.label}
                </Text>
                <MaterialDesignIcons
                    name={resolveStatGlyph(stat.iconKey) as never}
                    size={16}
                    color={statCardStyles.compactGlyph.color}
                />
            </View>

            <View style={statCardStyles.compactBody}>
                <StatCardBody body={stat.body} compact />
            </View>
        </View>
    )
}

function StatCardBody({ body, compact = false }: { body: StatBody; compact?: boolean }) {
    switch (body.kind) {
        case 'metric':
            return <Text style={statCardStyles.metricValue}>{body.value}</Text>

        case 'measure':
            return (
                <View>
                    <Text
                        style={
                            compact ? statCardStyles.compactValue : statCardStyles.measureValue
                        }
                    >
                        {body.value}
                    </Text>
                    {body.trend && (
                        <Text style={statCardStyles.trendLine}>
                            <Text style={[statCardStyles.trendValue, trendColour(body.trend.direction)]}>
                                {`${trendArrow(body.trend.direction)}${body.trend.value}`}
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

/** The designs prefix a rising or falling figure with an arrow. */
function trendArrow(direction: TrendDirection): string {
    switch (direction) {
        case 'up':
            return '\u2191'
        case 'down':
            return '\u2193'
        default:
            return ''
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
