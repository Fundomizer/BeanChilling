import { useCallback } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ActionButton from '../../components/common/ActionButton';
import AsyncState from '../../components/common/AsyncState';
import ScreenHeader from '../../components/common/ScreenHeader';
import HarvestEstimateCard from '../../components/farm/HarvestEstimateCard';
import FactRow from '../../components/roaster/FactRow';
import SectionCard from '../../components/roaster/SectionCard';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { useResource } from '../../hooks/useResource';
import { getFarm } from '../../services/farms/getFarms';
import { getHarvests } from '../../services/harvest/getHarvests';
import { getHarvestSummary } from '../../services/harvest/getHarvestSummary';
import { guestFarmDetailsStyle as styles } from '../../styles/guest/guestStyles';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS } from '../../styles/theme';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { farmComposition } from '../../utils/farmComposition';
import { formatLongDate } from '../../utils/formatHarvestDate';
import { RootStackParams } from '../../types/navigationTypes';

type FarmDetailsRoute = RouteProp<RootStackParams, 'FarmDetails'>;
type FarmDetailsNav = StackNavigationProp<RootStackParams, 'FarmDetails'>;

/** How many of the farm's latest records the screen lists before "View all records". */
const RECENT_RECORDS = 3

/**
 * The owner's own view of one farm (Figma "FarmDetails · Farm Owner"): the
 * harvest estimate roasters see, the records behind it, and the farm's details,
 * with Edit in the bar and Log harvest at the bottom. Opened from My farms.
 */
export default function FarmDetailsScreen() {
    const navigation = useNavigation<FarmDetailsNav>()
    const { farmId } = useRoute<FarmDetailsRoute>().params
    const bottomSpace = useBottomSafeSpace()

    const fetchFarm = useCallback((signal?: AbortSignal) => getFarm(farmId, signal), [farmId])
    const fetchSummary = useCallback((signal?: AbortSignal) => getHarvestSummary(farmId, signal), [farmId])
    const fetchRecords = useCallback(
        async (signal?: AbortSignal) => (await getHarvests(signal)).filter((record) => record.farmId === farmId),
        [farmId],
    )
    const { data: farm, loading, error, reload: reloadFarm } = useResource(fetchFarm, 'Could not load this farm')
    const { data: summary, reload: reloadSummary } = useResource(fetchSummary, 'Could not load harvests')
    const { data: records, reload: reloadRecords } = useResource(fetchRecords, 'Could not load harvests')

    // Logging a harvest or editing the farm opens on top of this screen, so
    // refresh on return
    useFocusEffect(
        useCallback(() => {
            reloadFarm()
            reloadSummary()
            reloadRecords()
        }, [reloadFarm, reloadSummary, reloadRecords]),
    )

    const recent = [...(records ?? [])].sort((a, b) => b.harvestDate.localeCompare(a.harvestDate))

    return (
        <View style={[roasterStyles.screen, { paddingBottom: bottomSpace }]}>
            <ScreenHeader
                title="Farm details"
                left="back"
                variant="appBar"
                onLeftPress={() => navigation.goBack()}
                right={
                    <Pressable
                        onPress={() => navigation.navigate('FarmForm', { farmId })}
                        style={styles.barAction}
                        accessibilityRole="button"
                        accessibilityLabel="Edit farm"
                    >
                        <MaterialDesignIcons name="pencil-outline" size={20} color={COLORS.rdPrimary} />
                        <Text style={styles.barActionLabel}>Edit</Text>
                    </Pressable>
                }
            />
            <AsyncState loading={loading} error={error} onRetry={reloadFarm} hasData={Boolean(farm)}>
                {farm && (
                    <>
                        <ScrollView contentContainerStyle={roasterStyles.body}>
                            <View style={styles.roasterTitleBlock}>
                                <Text style={styles.roasterFarmName}>
                                    {farm.name}
                                    {farm.code ? <Text style={roasterStyles.codeSuffix}>{` · ${farm.code}`}</Text> : null}
                                </Text>
                                <Text style={roasterStyles.bodySecondary}>{farm.address || 'No address set'}</Text>
                                <View style={styles.ownerRow}>
                                    {farm.code ? (
                                        <View style={styles.codeChip}>
                                            <Text style={styles.codeChipLabel}>{farm.code}</Text>
                                        </View>
                                    ) : null}
                                    <Text style={roasterStyles.bodySecondary}>Your farm</Text>
                                </View>
                            </View>

                            {summary && (
                                <SectionCard label="Harvest estimate">
                                    <HarvestEstimateCard
                                        summary={summary}
                                        onHowEstimated={() => navigation.navigate('HowEstimated', { farmId })}
                                    />
                                </SectionCard>
                            )}

                            <SectionCard label="Recorded harvests · actual">
                                {recent.length === 0 ? (
                                    <View style={styles.latestRow}>
                                        <Text style={roasterStyles.bodySecondary}>No harvests recorded yet</Text>
                                    </View>
                                ) : (
                                    recent.slice(0, RECENT_RECORDS).map((record, index) => (
                                        <Pressable
                                            key={record.id}
                                            onPress={() => navigation.navigate('HarvestForm', { harvestId: record.id })}
                                            accessibilityRole="button"
                                            style={({ pressed }) => [
                                                styles.latestRow,
                                                index > 0 && roasterStyles.factRowRule,
                                                pressed && styles.rowPressed,
                                            ]}
                                        >
                                            <Text style={roasterStyles.titleSmall}>{formatLongDate(record.harvestDate)}</Text>
                                            <Text style={styles.latestKg}>{`${record.quantity} kg`}</Text>
                                        </Pressable>
                                    ))
                                )}
                                {recent.length > RECENT_RECORDS && (
                                    <Pressable
                                        onPress={() => navigation.navigate('HarvestRecords')}
                                        accessibilityRole="button"
                                        style={[roasterStyles.factRow, roasterStyles.factRowRule]}
                                    >
                                        <Text style={[roasterStyles.titleSmall, styles.viewAll]}>View all records</Text>
                                        <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />
                                    </Pressable>
                                )}
                            </SectionCard>

                            <SectionCard label="Coffee on this farm" padded>
                                <Text style={roasterStyles.titleSmall}>
                                    {farmComposition(farm.treeCount, farm.arabicaCount, farm.robustaCount)}
                                </Text>
                            </SectionCard>

                            <SectionCard label="Farm information">
                                <FactRow label="Address" value={farm.address || 'No address set'} rule={false} />
                                {farm.coordinates && (
                                    <FactRow label="GPS coordinates" value={formatCoordinates(farm.coordinates)} />
                                )}
                            </SectionCard>

                            <ActionButton
                                label="View trees on map"
                                icon="map-outline"
                                tone="brandOutline"
                                shape="pill"
                                height={48}
                                onPress={() => navigation.navigate('ViewMap', { farmId })}
                            />
                        </ScrollView>

                        <View style={roasterStyles.footer}>
                            <ActionButton
                                label="Log harvest"
                                icon="basket-outline"
                                tone="brand"
                                shape="pill"
                                height={56}
                                onPress={() => navigation.navigate('HarvestForm', { harvestId: '', farmId })}
                            />
                        </View>
                    </>
                )}
            </AsyncState>
        </View>
    )
}
