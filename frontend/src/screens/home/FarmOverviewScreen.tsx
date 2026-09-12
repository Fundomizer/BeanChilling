import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ScreenHeader from '../../components/common/ScreenHeader';
import SectionHeading from '../../components/common/SectionHeading';
import AsyncState from '../../components/common/AsyncState';
import ActionButton from '../../components/common/ActionButton';
import YieldBar from '../../components/harvest/YieldBar';
import HarvestSummaryRow from '../../components/harvest/HarvestSummaryRow';
import { useFarmOverview } from '../../hooks/useFarmOverview';
import { RootStackParams } from '../../types/navigationTypes';
import { farmOverviewStyles } from '../../styles/harvest/farmOverviewStyle';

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

    const max = Math.max(0, ...(data?.yields ?? []).map((row) => row.amount))

    return (
        <View style={farmOverviewStyles.root}>
            {/* A tab root: there is nothing on the stack to go back to */}
            <ScreenHeader title="Farm Overview" left="none" />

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
                            {(data?.yields ?? []).map((row) => (
                                <YieldBar key={row.farmId} item={row} max={max} />
                            ))}
                        </View>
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
                        onPress={() => navigation.navigate('HarvestRecords')}
                    />
                </ScrollView>
            </AsyncState>
        </View>
    )
}
