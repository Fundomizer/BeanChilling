import { ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ActionButton from '../../components/common/ActionButton';
import ActionBar, { TAB_SCAN_RISE } from '../../components/common/ActionBar';
import AsyncState from '../../components/common/AsyncState';
import ScreenHeader from '../../components/common/ScreenHeader';
import SectionCard from '../../components/roaster/SectionCard';
import HarvestRecordRow from '../../components/harvest/HarvestRecordRow';
import { useHarvests } from '../../hooks/useHarvests';
import { useOwnerFarms } from '../../hooks/useOwnerFarms';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { isFarmOwner } from '../../services/auth/session';
import { RootStackParams } from '../../types/navigationTypes';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { harvestStyles as styles } from '../../styles/harvest/farmOverviewStyle';
import { codeTail } from '../../utils/codeTail';
import EmptyState from '../../components/common/EmptyState';
import { latestRecordedSeason } from '../../utils/harvestSeasons';

type FarmOverviewNav = StackNavigationProp<RootStackParams>;

/** How many of the latest harvests the tab lists. */
const RECENT = 3

/**
 * The Harvest tab (Figma "Harvest · Farm Overview"): each farm's last
 * recorded season as a bar, the latest harvests, and the two ways on.
 * Recorded figures only; estimates live on Farm details.
 */
export default function FarmOverviewScreen() {
    const navigation = useNavigation<FarmOverviewNav>()
    const farms = useOwnerFarms()
    const harvests = useHarvests()
    const canEdit = isFarmOwner()

    // A harvest logged from Home or the records list changes these totals
    useRefreshOnFocus(farms.reload)
    useRefreshOnFocus(harvests.reload)

    // From the owner's own records rather than the server's finished seasons,
    // so a farm whose first harvests were just logged doesn't read 0 kg
    const rows = (farms.data ?? []).map((entry) => {
        const season = latestRecordedSeason(harvests.data ?? [], entry.farm.id)
        return { farm: entry.farm, kg: season?.kg ?? 0, year: season?.end.slice(0, 4) }
    })
    const max = Math.max(1, ...rows.map((row) => row.kg))
    const years = [...new Set(rows.map((row) => row.year).filter(Boolean))]
    const codeOf = (farmId: string) => farms.data?.find((entry) => entry.farm.id === farmId)?.farm.code
    const recent = [...(harvests.data ?? [])].sort((a, b) => b.harvestDate.localeCompare(a.harvestDate)).slice(0, RECENT)

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="Harvest" left="none" variant="appBar" />
            <AsyncState loading={farms.loading} error={farms.error} onRetry={farms.reload} hasData={Boolean(farms.data)}>
                <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
                    <SectionCard label="Yield by farm" padded card>
                        {rows.length === 0 && (
                            <EmptyState
                                padded={false}
                                title="No farms yet"
                                detail="Each farm's recorded yield shows here once it has a harvest logged."
                            />
                        )}
                        {rows.map((row) => (
                            <View key={row.farm.id} style={styles.yieldRow}>
                                <View style={styles.yieldLabels}>
                                    <Text style={[roasterStyles.bodyText, styles.yieldName]} numberOfLines={2}>
                                        {row.farm.name}
                                        {row.farm.code ? <Text style={roasterStyles.codeSuffix}>{codeTail(row.farm.code)}</Text> : null}
                                    </Text>
                                    <Text style={styles.yieldKg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{`${Math.round(row.kg).toLocaleString()} kg`}</Text>
                                </View>
                                <View style={styles.track}>
                                    <View style={[styles.fill, { width: `${(row.kg / max) * 100}%` }]} />
                                </View>
                            </View>
                        ))}
                    </SectionCard>
                    <Text style={roasterStyles.bodySecondary}>
                        {`Recorded yield per farm for ${years.length === 1 ? `the ${years[0]} season` : 'its latest season'} (actual records, not estimates).`}
                    </Text>

                    <SectionCard label="Recent harvests" card>
                        {recent.length === 0 && (
                            <EmptyState
                                title="No harvests recorded yet"
                                detail={canEdit ? 'Log each pick and it shows here, newest first.' : 'Harvests logged on your farms show here.'}
                                actions={canEdit ? [{ label: 'Log a harvest', onPress: () => navigation.navigate('HarvestForm', { harvestId: '' }) }] : undefined}
                            />
                        )}
                        {recent.map((record, index) => (
                            <HarvestRecordRow
                                key={record.id}
                                record={record}
                                farmCode={codeOf(record.farmId)}
                                rule={index > 0}
                                onPress={canEdit ? () => navigation.navigate('HarvestForm', { harvestId: record.id }) : undefined}
                            />
                        ))}
                    </SectionCard>

                </ScrollView>
            </AsyncState>

            {/* Fixed above the tab bar, never scrolled away */}
            {/* Clear of the Scan button, which rises out of the tab bar below */}
            <ActionBar bottomSpace={TAB_SCAN_RISE}>
                <ActionButton
                    label="All records"
                    tone="brandOutline"
                    shape="pill"
                    height={48}
                    onPress={() => navigation.navigate('HarvestRecords')}
                />
                {canEdit && (
                    <ActionButton
                        label="Log harvest"
                        icon="basket-outline"
                        tone="brand"
                        shape="pill"
                        height={48}
                        onPress={() => navigation.navigate('HarvestForm', { harvestId: '' })}
                    />
                )}
            </ActionBar>
        </View>
    )
}
