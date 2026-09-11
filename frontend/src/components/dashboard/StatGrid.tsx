import { View } from 'react-native';
import { DashboardStat } from '../../types/DashboardTypes';
import StatCard from './StatCard';
import { statGridStyles } from '../../styles/dashboard/statGridStyle';

interface StatGridProps {
    stats: DashboardStat[];
    /** Passed straight to each tile; see StatCard. */
    variant?: 'illustrated' | 'compact';
}

/**
 * Two-column grid of stat tiles.
 *
 * Row-based rather than flexWrap so both cards in a row share a height, and so
 * an odd number of tiles leaves the last cell empty instead of stretching.
 * Widths are proportional, so this holds up on both 390pt and 428pt screens.
 */
export default function StatGrid({ stats, variant = 'illustrated' }: StatGridProps) {
    const rows: DashboardStat[][] = []
    for (let i = 0; i < stats.length; i += 2) {
        rows.push(stats.slice(i, i + 2))
    }

    return (
        <View style={statGridStyles.grid}>
            {rows.map((row, rowIndex) => (
                <View key={row[0]?.id ?? rowIndex} style={statGridStyles.row}>
                    {row.map((stat) => (
                        <StatCard key={stat.id} stat={stat} variant={variant} />
                    ))}
                    {row.length === 1 && <View style={statGridStyles.filler} />}
                </View>
            ))}
        </View>
    )
}
