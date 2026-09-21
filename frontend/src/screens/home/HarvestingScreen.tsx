import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ListScreen from '../../components/common/ListScreen';
import DetailCard from '../../components/common/DetailCard';
import IconButton from '../../components/common/IconButton';
import SectionHeading from '../../components/common/SectionHeading';
import { useHarvests } from '../../hooks/useHarvests';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { HarvestRecord } from '../../types/HarvestTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { formatHarvestDate } from '../../utils/formatHarvestDate';
import { COLORS } from '../../styles/theme';

type HarvestingNav = StackNavigationProp<RootStackParams>;

export default function HarvestingScreen() {
    const navigation = useNavigation<HarvestingNav>()
    const { data, loading, error, reload } = useHarvests()

    // The form opens on top of this list, so coming back doesn't remount it
    useRefreshOnFocus(reload)

    return (
        <ListScreen<HarvestRecord>
            title="Harvesting"
            onBack={() => navigation.goBack()}
            headerRight={
                <IconButton
                    name="plus"
                    label="Add a record"
                    onPress={() => navigation.navigate('HarvestForm', { harvestId: '' })}
                />
            }
            items={data}
            loading={loading}
            error={error}
            onRetry={reload}
            keyExtractor={(item) => item.id}
            header={
                // TODO wire the filter once the backend supports narrowing
                <SectionHeading title="Records" action={{ label: 'Filter', onPress: () => {} }} />
            }
            renderItem={(item) => (
                <DetailCard
                    fields={[
                        { label: 'Farm', value: item.farmName },
                        { label: 'Harvest Date', value: formatHarvestDate(item.harvestDate) },
                        { label: 'Quantity Harvested', value: `${item.quantity} ${item.unit}`.trim() },
                        { label: 'Quality Grade', value: item.qualityGrade },
                        { label: 'Harvest Method', value: item.harvestMethod },
                    ]}
                    trailing={
                        <IconButton
                            name="pencil"
                            label={`Edit the ${item.farmName} record`}
                            onPress={() => navigation.navigate('HarvestForm', { harvestId: item.id })}
                            size={22}
                            color={COLORS.chevron}
                        />
                    }
                />
            )}
        />
    )
}
