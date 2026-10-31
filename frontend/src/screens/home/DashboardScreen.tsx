import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { HomeTabParams, RootStackParams } from '../../types/navigationTypes';
import ActionButton from '../../components/common/ActionButton';
import AsyncState from '../../components/common/AsyncState';
import { useDashboard } from '../../hooks/useDashboard';
import { useActivityLogs } from '../../hooks/useActivityLogs';
import { lastSeasonKg, useOwnerFarms } from '../../hooks/useOwnerFarms';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { retryPreferredBase } from '../../services/apiClient';
import { formatExpectedPeriod } from '../../services/harvest/getHarvestSummary';
import { greetingForTime } from '../../utils/greetingForTime';
import { formatRelativeTime } from '../../utils/formatRelativeTime';
import { activityPreviewLines, farmEvents } from '../../utils/activityPreview';
import { formatLongDate, timeUntil } from '../../utils/formatHarvestDate';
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
    if (category === 'inquiry') return { name: 'email-outline', color: COLORS.rdPrimary }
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
                    {latest ? (
                        <Pressable
                            onPress={() => navigation.navigate('FarmDetails', { farmId: latest.farm.id })}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.latestCard, pressed && styles.pressed]}
                        >
                            <View style={styles.latestText}>
                                <Text style={roasterStyles.sectionLabel}>Latest harvest</Text>
                                <Text style={roasterStyles.titleSmall}>
                                    {latest.farm.name}
                                    {latest.farm.code ? <Text style={roasterStyles.codeSuffix}>{codeTail(latest.farm.code)}</Text> : null}
                                </Text>
                                <Text style={roasterStyles.bodyText}>
                                    {`${formatLongDate(latest.summary!.latest_harvest!.harvest_date)} · ${latest.summary!.latest_harvest!.quantity_kg} kg`}
                                </Text>
                                {estimate?.status === 'estimated' ? (
                                    <>
                                        <Text style={roasterStyles.bodyText}>
                                            {[
                                                `Next harvest: est. ${formatExpectedPeriod(estimate.expected_start, estimate.expected_end)}`,
                                                timeUntil(estimate.expected_start),
                                            ].filter(Boolean).join(' · ')}
                                        </Text>
                                        <Text style={styles.illustrative}>Illustrative estimate, not a recorded value</Text>
                                    </>
                                ) : (
                                    <Text style={roasterStyles.bodySecondary}>Next harvest: not enough data to estimate yet</Text>
                                )}
                            </View>
                            <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />
                        </Pressable>
                    ) : (
                        <View style={styles.latestCard}>
                            <View style={styles.latestText}>
                                <Text style={roasterStyles.sectionLabel}>Latest harvest</Text>
                                <Text style={roasterStyles.bodySecondary}>No harvests recorded yet. Log one after picking.</Text>
                            </View>
                        </View>
                    )}
                </AsyncState>

                <View style={styles.actions}>
                    <View style={styles.action}>
                        <ActionButton
                            label="Log harvest"
                            icon="plus"
                            tone="brand"
                            shape="pill"
                            height={48}
                            onPress={() => navigation.navigate('HarvestForm', { harvestId: '' })}
                        />
                    </View>
                    <View style={styles.action}>
                        <ActionButton
                            label="Scan & add tree"
                            icon="pine-tree"
                            tone="brandOutline"
                            shape="pill"
                            height={48}
                            onPress={() => navigation.navigate('Scanner')}
                        />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={roasterStyles.titleSmall}>Overview</Text>
                    <View style={styles.stats}>
                        <Pressable
                            onPress={() => navigation.navigate('Farms')}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
                        >
                            <View style={styles.statLabelRow}>
                                <Text style={[roasterStyles.sectionLabel, styles.statLabel]}>Farms</Text>
                                <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />
                            </View>
                            <Text style={styles.figure}>{farms.data ? all.length : '–'}</Text>
                            <Text style={roasterStyles.bodySecondary}>{`${trees.toLocaleString()} ${trees === 1 ? 'tree' : 'trees'}`}</Text>
                        </Pressable>
                        <Pressable
                            onPress={() => navigation.navigate('Harvest')}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
                        >
                            <View style={styles.statLabelRow}>
                                <Text style={[roasterStyles.sectionLabel, styles.statLabel]}>Last season yield</Text>
                                <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />
                            </View>
                            <Text style={styles.figure}>{farms.data ? `${yieldKg.toLocaleString()} kg` : '–'}</Text>
                        </Pressable>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={roasterStyles.titleSmall}>Recent activity</Text>
                    <View style={roasterStyles.card}>
                        {recentFarmEvents.slice(0, ACTIVITY_PREVIEW_COUNT).map((log) => {
                            const { headline, detail } = activityPreviewLines(log)
                            const glyph = activityGlyph(log.category)
                            return (
                                <View key={log.id} style={styles.activityRow}>
                                    <MaterialDesignIcons name={glyph.name as never} size={24} color={glyph.color} />
                                    <View style={styles.activityText}>
                                        <Text style={roasterStyles.titleSmall} numberOfLines={1}>{headline}</Text>
                                        <Text style={roasterStyles.bodySecondary} numberOfLines={1}>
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
        </View>
    )
}
