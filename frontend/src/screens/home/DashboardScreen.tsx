import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { HomeTabParams, RootStackParams } from '../../types/navigationTypes';
import ActionButton from '../../components/common/ActionButton';
import ActionBar, { TAB_SCAN_RISE } from '../../components/common/ActionBar';
import AsyncState from '../../components/common/AsyncState';
import { ProgressTally } from '../../components/common/EmptyState';
import FarmsMapPreview from '../../components/roaster/FarmsMapPreview';
import { estimateProgress, estimateTallyLabel } from '../../utils/estimateProgress';
import { useDashboard } from '../../hooks/useDashboard';
import { FarmWithSummary, lastSeasonKg, useOwnerFarms } from '../../hooks/useOwnerFarms';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { useTreeDraft } from '../../hooks/useTreeDraft';
import { retryPreferredBase } from '../../services/apiClient';
import { isFarmOwner } from '../../services/auth/session';
import { clearTreeDraft, draftProgressLabel } from '../../services/drafts/treeDraft';
import { greetingForTime } from '../../utils/greetingForTime';
import { pickedSoFar } from '../../utils/harvestSeasons';
import { toIsoDate } from '../../utils/isoDate';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS } from '../../styles/theme';
import { homeStyles as styles } from '../../styles/dashboard/dashboardScreenStyle';
import { codeTail } from '../../utils/codeTail';
import { HarvestRecord } from '../../types/HarvestTypes';

type DashboardNavProp = CompositeNavigationProp<
    BottomTabNavigationProp<HomeTabParams, 'Home'>,
    StackNavigationProp<RootStackParams>
>

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function count(value: string | number | null | undefined): number {
    return Number(String(value ?? '').replace(/,/g, '')) || 0
}

/** "today 9:42" / "Nov 9, 9:42" for the unfinished-tree banner. */
function savedWhen(iso: string): string {
    const saved = new Date(iso)
    const time = saved.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    const today = new Date()
    if (saved.toDateString() === today.toDateString()) return `today ${time}`
    return `${MONTHS[saved.getMonth()]} ${saved.getDate()}, ${time}`
}

/** One summary card: a big figure and what it counts, tapping through. */
function SummaryCard({ figure, unit, label, onPress, harvest = false }: {
    figure: string; unit?: string; label: string; onPress: () => void; harvest?: boolean
}) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${figure}${unit ? ` ${unit}` : ''} ${label}`}
            style={({ pressed }) => [styles.summaryCard, pressed && styles.pressed]}
        >
            <Text style={[styles.summaryFigure, harvest && styles.summaryFigureHarvest]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                {figure}
                {unit ? <Text style={styles.summaryUnit}>{` ${unit}`}</Text> : null}
            </Text>
            <View style={styles.summaryLabelRow}>
                <Text style={styles.summaryLabel} numberOfLines={1}>{label}</Text>
                <MaterialDesignIcons name="chevron-right" size={16} color={COLORS.rdTextSecondary} />
            </View>
        </Pressable>
    )
}

/**
 * One farm on Home (Figma redesign "Home · two farms"): its map, name, trees
 * by variety and where its harvest estimate stands. The map opens the farm's
 * tree map, the rest opens Farm details.
 */
function FarmCard({ entry, records, navigation }: { entry: FarmWithSummary; records: HarvestRecord[]; navigation: DashboardNavProp }) {
    const { farm, summary } = entry
    const estimate = summary?.estimate
    const waiting = estimateProgress(estimate)
    const trees = count(farm.treeCount)
    const picked = pickedSoFar(records, farm.id, toIsoDate(new Date()))

    return (
        <View style={styles.farmCard}>
            {farm.coordinates && (
                <FarmsMapPreview
                    farms={[farm]}
                    onViewMap={() => navigation.navigate('ViewMap', { farmId: farm.id })}
                    viewLabel="Trees on map"
                    accessibilityLabel={`${farm.name} trees on map`}
                />
            )}
            <Pressable
                onPress={() => navigation.navigate('FarmDetails', { farmId: farm.id })}
                accessibilityRole="button"
                style={({ pressed }) => [styles.farmInfo, pressed && styles.pressed]}
            >
                <View style={styles.farmNameRow}>
                    <Text style={styles.farmName} numberOfLines={2}>
                        {farm.name}
                        {farm.code ? <Text style={roasterStyles.codeSuffix}>{codeTail(farm.code)}</Text> : null}
                    </Text>
                    <MaterialDesignIcons name="chevron-right" size={22} color={COLORS.rdPrimary} />
                </View>
                <View style={styles.treeRow}>
                    <Text style={styles.treeTotal}>{`${trees.toLocaleString()} ${trees === 1 ? 'tree' : 'trees'}`}</Text>
                    {trees > 0 && (
                        <>
                            <View style={[styles.dot, { backgroundColor: COLORS.rdArabica }]} />
                            <Text style={styles.treeVariety}>{`Arabica ${count(farm.arabicaCount)}`}</Text>
                            <View style={[styles.dot, { backgroundColor: COLORS.rdRobusta }]} />
                            <Text style={styles.treeVariety}>{`Robusta ${count(farm.robustaCount)}`}</Text>
                        </>
                    )}
                </View>
            </Pressable>

            {estimate?.status === 'estimated' ? (
                // Progress toward the low end of the estimate: what has been
                // picked this season against what is expected for sure
                <Pressable
                    onPress={() => navigation.navigate('FarmDetails', { farmId: farm.id })}
                    accessibilityRole="button"
                    style={styles.estimateBlock}
                >
                    <View style={styles.estimateTrack}>
                        <View style={[styles.estimateFill, { width: `${Math.min(((picked ?? 0) / Math.max(estimate.low_kg, 1)) * 100, 100)}%` }]} />
                    </View>
                    <View style={styles.estimateTextRow}>
                        <Text style={styles.estimateText}>
                            <Text style={styles.estimatePicked}>{`${Math.round(picked ?? 0).toLocaleString()} kg`}</Text>
                            {' picked so far'}
                        </Text>
                        <Text style={styles.estimateText}>
                            {`Expect ${estimate.low_kg}–${estimate.high_kg} kg by ${MONTHS[Number(estimate.expected_end.slice(5, 7)) - 1]} ${estimate.expected_end.slice(0, 4)}`}
                        </Text>
                    </View>
                </Pressable>
            ) : waiting ? (
                <View style={styles.estimateBlock}>
                    <Pressable
                        onPress={() => navigation.navigate('HowEstimated', { farmId: farm.id })}
                        accessibilityRole="button"
                        accessibilityHint="Explains the harvest estimate"
                    >
                        <ProgressTally done={waiting.finished} total={waiting.needed} label={estimateTallyLabel(waiting)} />
                    </Pressable>
                    <Pressable
                        onPress={() => navigation.navigate('HarvestForm', { harvestId: '', farmId: farm.id, pastSeason: true })}
                        accessibilityRole="button"
                        hitSlop={8}
                        style={styles.pastHarvestLink}
                    >
                        <Text style={styles.linkLabel}>Add a past harvest</Text>
                        <MaterialDesignIcons name="chevron-right" size={18} color={COLORS.rdPrimary} />
                    </Pressable>
                </View>
            ) : null}
        </View>
    )
}

/**
 * The owner's Home (Figma redesign, Nov 11: "the homepage should be like a
 * summary"): an unfinished tree first, then farms, trees and last season's
 * harvest as three cards, then one card per farm with its estimate. Every
 * figure comes from the same records the Harvest tab and Farm details read.
 */
export default function DashboardScreen() {
    const navigation = useNavigation<DashboardNavProp>()
    const { dashboard, reloadDashboard } = useDashboard()
    const farms = useOwnerFarms()
    const draft = useTreeDraft()

    // Farms, trees and harvests are added on other screens while this tab
    // stays mounted underneath
    useRefreshOnFocus(reloadDashboard)
    useRefreshOnFocus(farms.reload)

    function reloadAll() {
        // Pull-to-refresh also re-checks the home server, so a request that
        // fell back to the local backend tries the tunnel again
        retryPreferredBase()
        reloadDashboard()
        farms.reload()
    }

    const all = farms.data?.farms ?? []
    const records = farms.data?.records ?? []
    const trees = all.reduce((sum, entry) => sum + count(entry.farm.treeCount), 0)
    // Each farm's last season, as its estimate counts it, added up
    const lastSeason = Math.round(all.reduce((sum, entry) => sum + lastSeasonKg(entry.summary), 0))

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
                {draft && (
                    <View style={styles.draftBanner} accessibilityRole="summary">
                        <View style={styles.draftHead}>
                            <MaterialDesignIcons name="playlist-edit" size={22} color={COLORS.rdText} />
                            <View style={styles.draftText}>
                                <Text style={roasterStyles.titleSmall}>You didn't finish adding a tree</Text>
                                <Text style={roasterStyles.bodySecondary}>
                                    {`${draft.farmName} · ${draftProgressLabel(draft)} · step ${draft.step} of 3 · ${savedWhen(draft.savedAt)}`}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.draftActions}>
                            <ActionButton label="Continue" tone="brand" shape="pill" height={48} onPress={() => navigation.navigate('AddTree', { farmId: draft.farmId, resume: true })} />
                            <ActionButton label="Discard" tone="dangerOutline" shape="pill" height={48} onPress={() => clearTreeDraft()} />
                        </View>
                    </View>
                )}

                <AsyncState loading={farms.loading} error={farms.error} onRetry={farms.reload} hasData={Boolean(farms.data)}>
                    {all.length === 0 ? (
                        <View style={styles.setupCard}>
                            <MaterialDesignIcons name="tractor-variant" size={32} color={COLORS.rdPrimary} />
                            <Text style={styles.setupTitle}>{isFarmOwner() ? 'Set up your first farm' : 'No farm yet'}</Text>
                            <Text style={roasterStyles.bodySecondary}>
                                Your farms, trees and harvests will show here. Add harvests from 2 seasons to get a harvest estimate.
                            </Text>
                            {isFarmOwner() && (
                                <>
                                    {[
                                        ['Add your farm', 'Name and location'],
                                        ['Add coffee trees', 'Tree photo, leaf photo and pin'],
                                        ['Log each harvest', 'Weight in kg after picking'],
                                    ].map(([title, detail], index) => (
                                        <View key={title} style={styles.setupStep}>
                                            <View style={[styles.setupNumber, index === 0 && styles.setupNumberFirst]}>
                                                <Text style={[styles.setupNumberText, index === 0 && styles.setupNumberTextFirst]}>{index + 1}</Text>
                                            </View>
                                            <View>
                                                <Text style={roasterStyles.titleSmall}>{title}</Text>
                                                <Text style={roasterStyles.bodySecondary}>{detail}</Text>
                                            </View>
                                        </View>
                                    ))}
                                    <ActionButton
                                        label="Add your first farm"
                                        icon="plus"
                                        tone="brand"
                                        shape="pill"
                                        height={56}
                                        onPress={() => navigation.navigate('FarmSetup', {})}
                                    />
                                </>
                            )}
                        </View>
                    ) : (
                        <>
                            <View style={styles.summaryRow}>
                                <SummaryCard figure={String(all.length)} label={all.length === 1 ? 'Farm' : 'Farms'} onPress={() => navigation.navigate('Farms')} />
                                <SummaryCard figure={trees.toLocaleString()} label={trees === 1 ? 'Coffee tree' : 'Coffee trees'} onPress={() => navigation.navigate('Farms')} />
                                <SummaryCard figure={lastSeason.toLocaleString()} unit="kg" label="Last season" onPress={() => navigation.navigate('Harvest')} harvest />
                            </View>
                            {all.map((entry) => (
                                <FarmCard key={entry.farm.id} entry={entry} records={records} navigation={navigation} />
                            ))}
                        </>
                    )}
                </AsyncState>
            </ScrollView>

            {/* Log harvest stays above the tab bar, never scrolled away. Clear
                of the Scan button, which rises out of the tab bar below */}
            {all.length > 0 && (
                <ActionBar bottomSpace={TAB_SCAN_RISE}>
                    <ActionButton
                        label="Log harvest"
                        icon="basket-outline"
                        tone="brand"
                        shape="pill"
                        height={56}
                        onPress={() => navigation.navigate('HarvestForm', { harvestId: '' })}
                    />
                </ActionBar>
            )}
        </View>
    )
}
