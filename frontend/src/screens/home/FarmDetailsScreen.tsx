import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Snackbar } from 'react-native-paper';
import ActionButton from '../../components/common/ActionButton';
import ActionBar from '../../components/common/ActionBar';
import AsyncState from '../../components/common/AsyncState';
import ScreenHeader from '../../components/common/ScreenHeader';
import HarvestEstimateCard from '../../components/farm/HarvestEstimateCard';
import FactRow from '../../components/roaster/FactRow';
import SectionCard from '../../components/roaster/SectionCard';
import { useTightRow } from '../../hooks/useLargeFont';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { useResource } from '../../hooks/useResource';
import { getFarm } from '../../services/farms/getFarms';
import { getHarvests } from '../../services/harvest/getHarvests';
import { harvestSummaryFromRecords } from '../../utils/harvestSeasons';
import { toIsoDate } from '../../utils/isoDate';
import { guestFarmDetailsStyle as styles } from '../../styles/guest/guestStyles';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS } from '../../styles/theme';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { farmComposition } from '../../utils/farmComposition';
import { formatLongDate } from '../../utils/formatHarvestDate';
import { farmProfileFacts } from '../../utils/farmProfile';
import { exportFarm } from '../../services/farms/exportFarm';
import { RootStackParams } from '../../types/navigationTypes';
import EmptyState from '../../components/common/EmptyState';
import { codeTail } from '../../utils/codeTail';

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
    const fetchRecords = useCallback(
        async (signal?: AbortSignal) => (await getHarvests(signal)).filter((record) => record.farmId === farmId),
        [farmId],
    )
    const { data: farm, loading, error, reload: reloadFarm } = useResource(fetchFarm, "Couldn't load this farm")
    const { data: records, reload: reloadRecords } = useResource(fetchRecords, "Couldn't load harvests")

    // Logging a harvest or editing the farm opens on top of this screen, so
    // refresh on return
    useFocusEffect(
        useCallback(() => {
            reloadFarm()
            reloadRecords()
        }, [reloadFarm, reloadRecords]),
    )

    const [exporting, setExporting] = useState(false)
    // The title needs the room: icons only in the bar at a large font size or on a narrow phone
    const largeFont = useTightRow()
    const [exportNotice, setExportNotice] = useState<string | null>(null)

    async function handleExport() {
        if (!farm || exporting) return
        setExporting(true)
        const result = await exportFarm(farm.id, farm.code)
        setExporting(false)
        setExportNotice(
            result.status === 'saved' ? `Saved to ${result.folder} as ${result.fileName}`
                : result.status === 'offline' ? 'Export needs a connection. Try again when online.'
                    : `Couldn't export: ${result.reason}`,
        )
    }

    const recent = [...(records ?? [])].sort((a, b) => b.harvestDate.localeCompare(a.harvestDate) || (b.harvestTime ?? '').localeCompare(a.harvestTime ?? ''))
    // From the same records as Home and the Harvest tab, so the three agree
    // (the server works out the same figures for roasters)
    const summary = records ? harvestSummaryFromRecords(records, farmId, toIsoDate(new Date()), farm ? {
        arabica: Number(String(farm.arabicaCount).replace(/,/g, '')) || 0,
        robusta: Number(String(farm.robustaCount).replace(/,/g, '')) || 0,
    } : undefined) : null

    return (
        <View style={[roasterStyles.screen, { paddingBottom: bottomSpace }]}>
            <ScreenHeader
                title="Farm details"
                left="back"
                variant="appBar"
                onLeftPress={() => navigation.goBack()}
                right={
                    // In the bar, so they never scroll away with the page
                    <View style={styles.barActions}>
                        <Pressable
                            onPress={handleExport}
                            disabled={exporting}
                            style={styles.barAction}
                            accessibilityRole="button"
                            accessibilityLabel="Export to Excel"
                        >
                            {exporting
                                ? <ActivityIndicator size="small" color={COLORS.rdPrimary} />
                                : <MaterialDesignIcons name="tray-arrow-down" size={20} color={COLORS.rdPrimary} />}
                            {!largeFont && <Text style={styles.barActionLabel}>Export</Text>}
                        </Pressable>
                        <Pressable
                            onPress={() => navigation.navigate('FarmForm', { farmId })}
                            style={styles.barAction}
                            accessibilityRole="button"
                            accessibilityLabel="Edit farm"
                        >
                            <MaterialDesignIcons name="pencil-outline" size={20} color={COLORS.rdPrimary} />
                            {!largeFont && <Text style={styles.barActionLabel}>Edit</Text>}
                        </Pressable>
                    </View>
                }
            />
            <AsyncState loading={loading} error={error} onRetry={reloadFarm} hasData={Boolean(farm)}>
                {farm && (
                    <>
                        <ScrollView contentContainerStyle={roasterStyles.body}>
                            <View style={styles.roasterTitleBlock}>
                                <Text style={styles.roasterFarmName}>
                                    {farm.name}
                                    {farm.code ? <Text style={roasterStyles.codeSuffix}>{codeTail(farm.code)}</Text> : null}
                                </Text>
                                <Text style={roasterStyles.bodySecondary}>{farm.address || 'No address set'}</Text>
                            </View>

                            {summary && (
                                <SectionCard label="Harvest estimate">
                                    <HarvestEstimateCard
                                        summary={summary}
                                        onHowEstimated={() => navigation.navigate('HowEstimated', { farmId })}
                                        onAddPastHarvest={() => navigation.navigate('HarvestForm', { harvestId: '', farmId, pastSeason: true })}
                                        owner
                                    />
                                </SectionCard>
                            )}

                            <SectionCard label="Recorded harvests" card>
                                {recent.length === 0 ? (
                                    <EmptyState
                                        title="No harvests recorded yet"
                                        detail="Log each pick here and this farm's estimate builds from them."
                                        actions={[{ label: 'Log a harvest', onPress: () => navigation.navigate('HarvestForm', { harvestId: '', farmId }) }]}
                                    />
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
                                {farmProfileFacts(farm).map((fact) => (
                                    <FactRow key={fact.label} label={fact.label} value={fact.value} />
                                ))}
                            </SectionCard>
                        </ScrollView>

                        <ActionBar>
                            <ActionButton
                                label="Trees on map"
                                icon="map-outline"
                                tone="brandOutline"
                                shape="pill"
                                height={56}
                                onPress={() => navigation.navigate('ViewMap', { farmId })}
                            />
                            <ActionButton
                                label="Log harvest"
                                icon="basket-outline"
                                tone="brand"
                                shape="pill"
                                height={56}
                                onPress={() => navigation.navigate('HarvestForm', { harvestId: '', farmId })}
                            />
                        </ActionBar>
                    </>
                )}
            </AsyncState>

            <Snackbar
                visible={exportNotice !== null}
                onDismiss={() => setExportNotice(null)}
                duration={Snackbar.DURATION_LONG}
            >
                {exportNotice ?? ''}
            </Snackbar>
        </View>
    )
}
