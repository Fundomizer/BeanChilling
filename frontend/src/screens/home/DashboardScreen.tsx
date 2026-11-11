import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { HomeTabParams, RootStackParams } from '../../types/navigationTypes';
import ActionButton from '../../components/common/ActionButton';
import ActionBar, { TAB_SCAN_RISE } from '../../components/common/ActionBar';
import AsyncState from '../../components/common/AsyncState';
import EmptyState from '../../components/common/EmptyState';
import { estimateProgress, estimateTallyLabel, estimateWaitingDetail, estimateWaitingShort } from '../../utils/estimateProgress';
import { useDashboard } from '../../hooks/useDashboard';
import { useActivityLogs } from '../../hooks/useActivityLogs';
import { lastSeasonKg, useOwnerFarms } from '../../hooks/useOwnerFarms';
import { useTightRow } from '../../hooks/useLargeFont';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { retryPreferredBase } from '../../services/apiClient';
import { isFarmOwner } from '../../services/auth/session';
import { formatExpectedPeriod } from '../../services/harvest/getHarvestSummary';
import { greetingForTime } from '../../utils/greetingForTime';
import { formatRelativeTime } from '../../utils/formatRelativeTime';
import { activityPreviewLines, farmEvents } from '../../utils/activityPreview';
import { timeUntil } from '../../utils/formatHarvestDate';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS } from '../../styles/theme';
import { homeStyles as styles } from '../../styles/dashboard/dashboardScreenStyle';
import { codeTail } from '../../utils/codeTail';

type DashboardNavProp = CompositeNavigationProp<
    BottomTabNavigationProp<HomeTabParams, 'Home'>,
    StackNavigationProp<RootStackParams>
>

/** How many activity rows Home shows before "See all activity". */
const ACTIVITY_PREVIEW_COUNT = 2

/** Activity glyphs on Home: trees green-brown, harvests gold, the rest neutral. */
function activityGlyph(category?: string): { name: string; color: string } {
    if (category === 'tree') return { name: 'pine-tree', color: COLORS.rdPrimary }
    if (category === 'record' || category === 'harvest') return { name: 'basket-outline', color: COLORS.rdHarvest }
    if (category === 'farm') return { name: 'tractor-variant', color: COLORS.rdPrimary }
    return { name: 'history', color: COLORS.rdTextSecondary }
}

/**
 * The owner's Home (Figma "Home · Farm Owner / Farmer"): the latest harvest
 * with the next one's estimate, the two everyday actions, two figures, and
 * the latest activity.
 */
export default function DashboardScreen() {
    const navigation = useNavigation<DashboardNavProp>()
    const { dashboard, reloadDashboard } = useDashboard()
    const activity = useActivityLogs()
    const farms = useOwnerFarms()

    // Farms, trees and harvests are added on other screens while this tab
    // stays mounted underneath
    useRefreshOnFocus(reloadDashboard)
    useRefreshOnFocus(activity.reload)
    useRefreshOnFocus(farms.reload)

    const recentFarmEvents = farmEvents(activity.data ?? [])

    function reloadAll() {
        // Pull-to-refresh also re-checks the home server, so a request that
        // fell back to the local backend tries the tunnel again
        retryPreferredBase()
        reloadDashboard()
        activity.reload()
        farms.reload()
    }

    const all = farms.data ?? []
    const latest = all
        .filter((entry) => entry.summary?.latest_harvest)
        .sort((a, b) => b.summary!.latest_harvest!.harvest_date.localeCompare(a.summary!.latest_harvest!.harvest_date))[0]
    const trees = all.reduce((sum, entry) => sum + (Number(entry.farm.treeCount.replace(/,/g, '')) || 0), 0)
    const yieldKg = Math.round(all.reduce((sum, entry) => sum + lastSeasonKg(entry.summary), 0))
    const estimate = latest?.summary?.estimate
    const waiting = estimateProgress(estimate)
    // At a large font size or on a narrow phone the bar's label and value no
    // longer fit beside a useful length of track
    const stackBars = useTightRow()

    return (
        <View style={roasterStyles.screen}>
            <View style={styles.header}>
                <Text style={styles.greeting}>
                    {dashboard.data?.userName ? `${greetingForTime()}, ${dashboard.data.userName}` : greetingForTime()}
                </Text>
            </View>

            <ScrollView
                contentContainerStyle={styles.body}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={farms.loading && farms.data !== null} onRefresh={reloadAll} tintColor={COLORS.rdPrimary} />
                }
            >
                <AsyncState loading={farms.loading} error={farms.error} onRetry={farms.reload} hasData={Boolean(farms.data)}>
                    {/* The one bold moment on Home: the next harvest, as a date and a
                        kg range in the display serif, with last season beside it */}
                    <View style={styles.hero}>
                        <Text style={roasterStyles.bodySecondary}>Next harvest</Text>
                        {estimate?.status === 'estimated' ? (
                            <>
                                <Text style={styles.heroPeriod} maxFontSizeMultiplier={1.4}>{formatExpectedPeriod(estimate.expected_start, estimate.expected_end)}</Text>
                                <Text style={styles.heroKg} maxFontSizeMultiplier={1.4}>{`${estimate.low_kg}–${estimate.high_kg} kg`}</Text>
                                <Text style={roasterStyles.bodySecondary}>
                                    {['Fresh cherry, estimated', timeUntil(estimate.expected_start)].filter(Boolean).join(' · ')}
                                </Text>
                                <View style={styles.heroBars}>
                                    <View style={[styles.heroBar, stackBars && styles.heroBarStacked]}>
                                        <Text style={[styles.heroBarLabel, stackBars && styles.heroBarLabelStacked]}>Recorded last season</Text>
                                        <View style={styles.heroTrack}>
                                            <View style={[styles.heroFill, { width: `${(estimate.last_season_kg / Math.max(estimate.high_kg, estimate.last_season_kg, 1)) * 100}%` }]} />
                                        </View>
                                        <Text style={[styles.heroBarValue, stackBars && styles.heroBarValueStacked]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{`${Math.round(estimate.last_season_kg)} kg`}</Text>
                                    </View>
                                    <View style={[styles.heroBar, stackBars && styles.heroBarStacked]}>
                                        <Text style={[styles.heroBarLabel, stackBars && styles.heroBarLabelStacked]}>Estimated next season</Text>
                                        <View style={styles.heroTrack}>
                                            <View style={[styles.heroSure, { width: `${(estimate.low_kg / Math.max(estimate.high_kg, estimate.last_season_kg, 1)) * 100}%` }]} />
                                            <View style={[styles.heroRange, {
                                                left: `${(estimate.low_kg / Math.max(estimate.high_kg, estimate.last_season_kg, 1)) * 100}%`,
                                                width: `${Math.max(((estimate.high_kg - estimate.low_kg) / Math.max(estimate.high_kg, estimate.last_season_kg, 1)) * 100, 2)}%`,
                                            }]} />
                                        </View>
                                        <Text style={[styles.heroBarValue, stackBars && styles.heroBarValueStacked]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{`${estimate.low_kg}–${estimate.high_kg} kg`}</Text>
                                    </View>
                                </View>
                            </>
                        ) : latest ? (
                            <EmptyState
                                padded={false}
                                titleStyle={styles.heroPeriod}
                                title={waiting ? estimateWaitingShort(waiting) : 'Estimate on its way'}
                                progress={waiting ? { done: waiting.finished, total: waiting.needed, label: estimateTallyLabel(waiting) } : undefined}
                                detail={waiting ? estimateWaitingDetail(waiting, 'owner') : undefined}
                                actions={[{
                                    label: 'Add a past harvest',
                                    onPress: () => navigation.navigate('HarvestForm', { harvestId: '', farmId: latest.farm.id, pastSeason: true }),
                                }]}
                            />
                        ) : all.length > 0 ? (
                            <EmptyState
                                padded={false}
                                titleStyle={styles.heroPeriod}
                                title="No harvests yet"
                                detail="Log each pick with Log harvest below. With 2 finished seasons logged, the next harvest is estimated here."
                                actions={[{
                                    label: 'Add a past harvest',
                                    onPress: () => navigation.navigate('HarvestForm', { harvestId: '', pastSeason: true }),
                                }]}
                            />
                        ) : (
                            <EmptyState
                                padded={false}
                                titleStyle={styles.heroPeriod}
                                title={isFarmOwner() ? 'Add your farm first' : 'No farm yet'}
                                detail={isFarmOwner()
                                    ? 'Harvests are logged against a farm. Add one, then log each pick to build the estimate.'
                                    : 'Once the farm owner adds a farm, its harvests and estimate show here.'}
                                actions={isFarmOwner() ? [{ label: 'Add a farm', onPress: () => navigation.navigate('FarmForm', { farmId: '' }) }] : undefined}
                            />
                        )}
                        {latest && (
                            <Pressable
                                onPress={() => navigation.navigate('FarmDetails', { farmId: latest.farm.id })}
                                accessibilityRole="button"
                                style={({ pressed }) => [styles.heroFarm, pressed && styles.pressedText]}
                            >
                                <Text style={styles.heroFarmName} numberOfLines={2}>
                                    {latest.farm.name}
                                    {latest.farm.code ? <Text style={roasterStyles.codeSuffix}>{codeTail(latest.farm.code)}</Text> : null}
                                </Text>
                                <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdPrimary} style={styles.heroChevron} />
                            </Pressable>
                        )}
                    </View>
                </AsyncState>

                {/* Two lines of the ledger instead of stat tiles */}
                <View style={roasterStyles.ledger}>
                    <Pressable onPress={() => navigation.navigate('Farms')} accessibilityRole="button" style={({ pressed }) => [styles.line, pressed && styles.pressed]}>
                        <Text style={styles.lineLabel}>Farms and trees</Text>
                        <Text style={styles.lineValue}>
                            {farms.data ? `${all.length} ${all.length === 1 ? 'farm' : 'farms'}, ${trees.toLocaleString()} ${trees === 1 ? 'tree' : 'trees'}` : '–'}
                        </Text>
                        <MaterialDesignIcons name="chevron-right" size={20} color={COLORS.rdTextSecondary} />
                    </Pressable>
                    <Pressable onPress={() => navigation.navigate('Harvest')} accessibilityRole="button" style={({ pressed }) => [styles.line, styles.lineRule, pressed && styles.pressed]}>
                        {/* The hero above is one farm; this total is every farm, so it says so once there are two */}
                        <Text style={styles.lineLabel}>{all.length > 1 ? 'Harvested last season, all farms' : 'Harvested last season'}</Text>
                        <Text style={styles.lineValue}>{farms.data ? `${yieldKg.toLocaleString()} kg` : '–'}</Text>
                        <MaterialDesignIcons name="chevron-right" size={20} color={COLORS.rdTextSecondary} />
                    </Pressable>
                </View>

                <View style={styles.section}>
                    <Text style={roasterStyles.titleSmall}>Recent activity</Text>
                    <View style={roasterStyles.ledger}>
                        {recentFarmEvents.slice(0, ACTIVITY_PREVIEW_COUNT).map((log) => {
                            const { headline, detail } = activityPreviewLines(log)
                            const glyph = activityGlyph(log.category)
                            return (
                                <View key={log.id} style={styles.activityRow}>
                                    <View style={[styles.activityDot, { backgroundColor: glyph.color }]} />
                                    <View style={styles.activityText}>
                                        <Text style={roasterStyles.titleSmall} numberOfLines={2}>{headline}</Text>
                                        <Text style={roasterStyles.bodySecondary} numberOfLines={2}>
                                            {[detail, formatRelativeTime(log.createdAt, Date.now(), 'short')].filter(Boolean).join(' · ')}
                                        </Text>
                                    </View>
                                </View>
                            )
                        })}
                        {activity.data && recentFarmEvents.length === 0 && (
                            <View style={styles.activityRow}>
                                <Text style={roasterStyles.bodySecondary}>
                                    Nothing yet. Trees you add and harvests you log show up here.
                                </Text>
                            </View>
                        )}
                        <Pressable
                            onPress={() => navigation.navigate('ActivityLogs')}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.seeAll, pressed && styles.pressed]}
                        >
                            <Text style={[roasterStyles.titleSmall, styles.seeAllLabel]}>See all activity</Text>
                            <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />
                        </Pressable>
                    </View>
                </View>
            </ScrollView>

            {/* Log harvest stays above the tab bar, never scrolled away. Scanning
                and adding a tree is the raised Scan button in the tab bar, so Home
                doesn't repeat it */}
            {/* Clear of the Scan button, which rises out of the tab bar below */}
            <ActionBar bottomSpace={TAB_SCAN_RISE}>
                <ActionButton
                    label="Log harvest"
                    icon="basket-outline"
                    tone="brand"
                    shape="pill"
                    height={48}
                    onPress={() => navigation.navigate('HarvestForm', { harvestId: '' })}
                />
            </ActionBar>
        </View>
    )
}
