import { ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ScreenHeader from '../../components/common/ScreenHeader';
import SectionHeading from '../../components/common/SectionHeading';
import AsyncState from '../../components/common/AsyncState';
import ActionButton from '../../components/common/ActionButton';
import YieldBar from '../../components/harvest/YieldBar';
import HarvestSummaryRow from '../../components/harvest/HarvestSummaryRow';
import { useFarmOverview } from '../../hooks/useFarmOverview';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { RootStackParams } from '../../types/navigationTypes';
import { FarmYield } from '../../types/HarvestTypes';
import { COLORS } from '../../styles/theme';
import { farmOverviewStyles } from '../../styles/harvest/farmOverviewStyle';

/** Bar colours, cycled so each farm reads distinctly against the others. */
const YIELD_COLORS = [COLORS.accentGreen, COLORS.amber];
/** The benchmark bars share one muted colour, set apart from the user's own farms. */
const BENCHMARK_COLOR = COLORS.mutedInk

function formatKg(amount: number): string {
    return `${Math.round(amount).toLocaleString()} kg`
}

type FarmOverviewNav = StackNavigationProp<RootStackParams>;

/**
 * The Harvest tab: how the farms compare and what the recent periods produced.
 *
 * The full record list lives behind "View All Harvest Records" rather than on
 * this screen, matching the designs.
 */
export default function FarmOverviewScreen() {
    const navigation = useNavigation<FarmOverviewNav>()
    const { data, loading, error, reload } = useFarmOverview()

    // A harvest logged from Home or the records list changes these totals
    useRefreshOnFocus(reload)

    // "Average Farm" and "Nearby Farms" (thesis Figure 18) drawn as two more
    // bars in the same chart, rather than a separate section -- they only
    // mean anything next to the user's own farms. Either is left out when
    // there's nothing to compare against yet (see FarmOverviewBenchmark).
    const benchmarkRows: FarmYield[] = []
    if (data?.benchmark.averageFarmKg !== null && data?.benchmark.averageFarmKg !== undefined) {
        benchmarkRows.push({
            farmId: 'benchmark-average',
            farmName: 'Average Farm',
            total: formatKg(data.benchmark.averageFarmKg),
            amount: data.benchmark.averageFarmKg,
        })
    }
    if (data?.benchmark.nearbyFarmsKg !== null && data?.benchmark.nearbyFarmsKg !== undefined) {
        benchmarkRows.push({
            farmId: 'benchmark-nearby',
            farmName: `Nearby Farms (${data.benchmark.nearbyFarmsCount})`,
            total: formatKg(data.benchmark.nearbyFarmsKg),
            amount: data.benchmark.nearbyFarmsKg,
        })
    }
    const yieldRows = [...(data?.yields ?? []), ...benchmarkRows]
    const max = Math.max(0, ...yieldRows.map((row) => row.amount))

    return (
        <View style={farmOverviewStyles.root}>
            {/* The designs draw a chevron here, but this is a tab root with
                nothing to pop, so it returns to the dashboard. */}
            <ScreenHeader
                title="Farm Overview"
                left="back"
                onLeftPress={() => navigation.navigate('Home', { screen: 'Home' })}
                align="left"
            />

            <AsyncState
                loading={loading}
                error={error}
                onRetry={reload}
                hasData={Boolean(data)}
            >
                <ScrollView
                    contentContainerStyle={farmOverviewStyles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={farmOverviewStyles.section}>
                        <SectionHeading title="Yield Comparison" variant="label" />

                        <View style={farmOverviewStyles.card}>
                            {yieldRows.map((row, index) => (
                                <YieldBar
                                    key={row.farmId}
                                    item={row}
                                    max={max}
                                    color={row.farmId.startsWith('benchmark-') ? BENCHMARK_COLOR : YIELD_COLORS[index % YIELD_COLORS.length]}
                                />
                            ))}
                        </View>

                        {benchmarkRows.length > 0 && (
                            <Text style={farmOverviewStyles.benchmarkCaption}>
                                Average Farm and Nearby Farms are a proof of concept, computed from other farms
                                recorded in the system.
                            </Text>
                        )}
                    </View>

                    <View style={farmOverviewStyles.section}>
                        <SectionHeading title="Harvest Summary" variant="label" />

                        <View style={farmOverviewStyles.card}>
                            {(data?.summary ?? []).map((row) => (
                                <HarvestSummaryRow key={row.id} item={row} />
                            ))}
                        </View>
                    </View>

                    <ActionButton
                        label="View All Harvest Records"
                        tone="outline"
                        onPress={() => navigation.navigate('HarvestRecords')}
                    />
                </ScrollView>
            </AsyncState>
        </View>
    )
}
