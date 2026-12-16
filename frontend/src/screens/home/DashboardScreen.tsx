import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import GetLocation from 'react-native-get-location';
import { HomeTabParams, RootStackParams } from '../../types/navigationTypes';
import ActionButton from '../../components/common/ActionButton';
import { TAB_SCAN_RISE } from '../../components/common/ActionBar';
import AsyncState from '../../components/common/AsyncState';
import AllFarmsMap, { AllFarmsMapHandle } from '../../components/farm/AllFarmsMap';
import { count, monthYear } from '../../components/farm/OwnerFarmCard';
import { useDashboard } from '../../hooks/useDashboard';
import { FarmWithSummary, lastSeasonKg, useOwnerFarms } from '../../hooks/useOwnerFarms';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { useStreetsOrSatellite } from '../../hooks/useStreetsOrSatellite';
import { useTreeDraft } from '../../hooks/useTreeDraft';
import { isFarmOwner } from '../../services/auth/session';
import { clearTreeDraft, draftProgressLabel } from '../../services/drafts/treeDraft';
import { greetingForTime } from '../../utils/greetingForTime';
import { Variety } from '../../utils/harvestSeasons';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS } from '../../styles/theme';
import { homeStyles as styles } from '../../styles/dashboard/dashboardScreenStyle';
import { CoffeeTree } from '../../types/GISTypes';

type DashboardNavProp = CompositeNavigationProp<
    BottomTabNavigationProp<HomeTabParams, 'Home'>,
    StackNavigationProp<RootStackParams>
>

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const VARIETIES: { key: Variety; name: string; color: string }[] = [
    { key: 'arabica', name: 'Arabica', color: COLORS.rdArabica },
    { key: 'robusta', name: 'Robusta', color: COLORS.rdRobusta },
]
// Roughly the height of the sheet at the bottom, kept clear when framing farms
const SHEET_SPACE = 280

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
            style={({ pressed }) => [styles.summaryCard, styles.summaryCardOnMap, pressed && styles.pressed]}
        >
            <Text style={[styles.summaryFigure, harvest && styles.summaryFigureHarvest]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                {figure}
                {unit ? <Text style={styles.summaryUnit}>{` ${unit}`}</Text> : null}
            </Text>
            <View style={styles.summaryLabelRow}>
                <Text style={styles.summaryLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Text>
                <MaterialDesignIcons name="chevron-right" size={16} color={COLORS.rdTextSecondary} />
            </View>
        </Pressable>
    )
}

type VarietyExpectation = { low: number; high: number; end: string; farms: string[] } | null

/**
 * The next harvest of each variety, added up over the farms that have an
 * estimate for it, and the farms still short of the 2 seasons it needs.
 */
export function expectedByVariety(entries: FarmWithSummary[]) {
    const byVariety: Record<Variety, VarietyExpectation> = { arabica: null, robusta: null }
    const estimatedFarms = new Set<string>()
    const varietiesGrown = new Set<Variety>()
    for (const { farm, summary } of entries) {
        for (const { key } of VARIETIES) {
            const trees = count(key === 'arabica' ? farm.arabicaCount : farm.robustaCount)
            if (trees > 0) varietiesGrown.add(key)
            const estimate = summary?.by_variety?.[key]?.estimate
            if (estimate?.status !== 'estimated') continue
            estimatedFarms.add(farm.id)
            const current = byVariety[key]
            byVariety[key] = {
                low: (current?.low ?? 0) + estimate.low_kg,
                high: (current?.high ?? 0) + estimate.high_kg,
                end: current && current.end > estimate.expected_end ? current.end : estimate.expected_end,
                farms: [...(current?.farms ?? []), farm.name],
            }
        }
    }
    const waiting = entries.filter((entry) => !estimatedFarms.has(entry.farm.id))
    // The fewest seasons any waiting farm still needs
    const seasonsShort = Math.min(...waiting.map(({ summary }) => {
        const estimate = summary?.estimate
        return estimate?.status === 'not_enough_data'
            ? Math.max(estimate.seasons_needed - (estimate.seasons_added ?? estimate.closed_seasons), 1)
            : 1
    }))
    const from = entries.filter((entry) => estimatedFarms.has(entry.farm.id)).map((entry) => entry.farm.name)
    const end = [byVariety.arabica?.end, byVariety.robusta?.end].filter(Boolean).sort().pop() ?? null
    return { byVariety, varietiesGrown, from, waiting, seasonsShort, end }
}

function farmList(names: string[]): string {
    return names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/**
 * The owner's Home (Figma 580:6, Nov 12): every farm on one map filling the
 * screen, the summary numbers floating on top, and a sheet at the bottom
 * with the next harvest of each variety and Log harvest. Tapping a farm's
 * name zooms in to its trees. With an unfinished tree, its banner sits under
 * the summary (Figma 580:183).
 */
export default function DashboardScreen() {
    const navigation = useNavigation<DashboardNavProp>()
    const { dashboard, reloadDashboard } = useDashboard()
    const farms = useOwnerFarms()
    const draft = useTreeDraft()
    const { mapStyle, toggle } = useStreetsOrSatellite()
    const { width, height } = useWindowDimensions()
    const mapRef = useRef<AllFarmsMapHandle>(null)
    const [selectedId, setSelectedId] = useState<string | null>(null)
    const [topHeight, setTopHeight] = useState(220)

    // Farms, trees and harvests are added on other screens while this tab
    // stays mounted underneath
    useRefreshOnFocus(reloadDashboard)
    useRefreshOnFocus(farms.reload)

    const all = farms.data?.farms ?? []
    const trees = all.reduce((sum, entry) => sum + count(entry.farm.treeCount), 0)
    // Each farm's last season, as its estimate counts it, added up
    const lastSeason = Math.round(all.reduce((sum, entry) => sum + lastSeasonKg(entry.summary), 0))
    const selected = all.find((entry) => entry.farm.id === selectedId) ?? null
    // The sheet speaks for the tapped farm, or for all of them
    const expected = expectedByVariety(selected ? [selected] : all)
    const located = all.filter((entry) => entry.farm.coordinates)

    function openTree(tree: CoffeeTree) {
        navigation.navigate('TreeDetails', { tree })
    }

    function locate() {
        GetLocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 })
            .then((here) => mapRef.current?.flyTo([here.longitude, here.latitude], 17))
            .catch(() => {})
    }

    const greeting = dashboard.data?.userName ? `${greetingForTime()}, ${dashboard.data.userName}` : greetingForTime()

    // No farm yet: the first-farm setup card, as before
    if (farms.data && all.length === 0) {
        return (
            <View style={roasterStyles.screen}>
                <View style={styles.header}>
                    <Text style={styles.greeting}>{greeting}</Text>
                </View>
                <ScrollView contentContainerStyle={styles.body}>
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
                </ScrollView>
            </View>
        )
    }

    const sheetNote = (() => {
        if (selected) {
            return expected.from.length ? `${selected.farm.name}, from its past harvests.` : `${selected.farm.name} needs ${expected.seasonsShort} more ${expected.seasonsShort === 1 ? 'season' : 'seasons'} for an estimate.`
        }
        if (!expected.from.length) return `Add harvests from 2 seasons for an estimate.`
        if (!expected.waiting.length) return `From ${farmList(expected.from)}.`
        const others = expected.waiting.length
        return `From ${farmList(expected.from)}. The other ${others === 1 ? 'farm needs' : `${others} farms need`} ${expected.seasonsShort} more ${expected.seasonsShort === 1 ? 'season' : 'seasons'}.`
    })()

    return (
        <View style={styles.mapHome}>
            <AsyncState loading={farms.loading} error={farms.error} onRetry={farms.reload} hasData={Boolean(farms.data)}>
                {located.length > 0 ? (
                    <AllFarmsMap
                        ref={mapRef}
                        farms={all.map((entry) => entry.farm)}
                        mapStyle={mapStyle}
                        owner
                        selectedId={selectedId}
                        onSelect={(farm) => setSelectedId(farm?.id ?? null)}
                        onOpenTree={openTree}
                        treeCounts
                        // The farms sit between the summary on top and the sheet below
                        frame={{ width, height: Math.max(height - topHeight - SHEET_SPACE - 80, 200) }}
                        margins={{ x: 110, y: 30 }}
                        maxZoom={17}
                    />
                ) : (
                    <View style={roasterStyles.screen} />
                )}
            </AsyncState>

            <View style={styles.floatingTop} pointerEvents="box-none" onLayout={(event) => setTopHeight(event.nativeEvent.layout.height)}>
                <View style={[styles.summaryPanel, { marginTop: 12 }]}>
                    <Text style={styles.summaryGreeting} numberOfLines={1}>{greeting}</Text>
                    <View style={styles.summaryRow}>
                        <SummaryCard figure={String(all.length)} label={all.length === 1 ? 'Farm' : 'Farms'} onPress={() => navigation.navigate('Farms')} />
                        <SummaryCard figure={trees.toLocaleString()} label={trees === 1 ? 'Coffee tree' : 'Coffee trees'} onPress={() => navigation.navigate('Farms')} />
                        <SummaryCard figure={lastSeason.toLocaleString()} unit="kg" label="Last harvest" onPress={() => navigation.navigate('Harvest')} harvest />
                    </View>
                </View>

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

                <View style={styles.mapToolsRow} pointerEvents="box-none">
                    {selected ? (
                        <Pressable
                            onPress={() => { setSelectedId(null); mapRef.current?.showAll() }}
                            accessibilityRole="button"
                            style={styles.hintPill}
                        >
                            <MaterialDesignIcons name="arrow-expand-all" size={20} color={COLORS.rdPrimary} />
                            <Text style={styles.hintText}>Show all farms</Text>
                        </Pressable>
                    ) : located.length > 0 ? (
                        <View style={styles.hintPill}>
                            <MaterialDesignIcons name="gesture-tap" size={22} color={COLORS.rdPrimary} />
                            <Text style={styles.hintText}>Tap a farm name to zoom in</Text>
                        </View>
                    ) : <View />}
                    <View style={styles.mapTools} pointerEvents="box-none">
                        <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel="Map or satellite" style={styles.mapToolRound}>
                            <MaterialDesignIcons name="layers-outline" size={24} color={COLORS.rdText} />
                        </Pressable>
                        <View style={styles.mapToolGroup}>
                            <Pressable onPress={() => mapRef.current?.zoomBy(1)} accessibilityRole="button" accessibilityLabel="Zoom in" style={styles.mapTool}>
                                <MaterialDesignIcons name="plus" size={24} color={COLORS.rdText} />
                            </Pressable>
                            <Pressable onPress={() => mapRef.current?.zoomBy(-1)} accessibilityRole="button" accessibilityLabel="Zoom out" style={styles.mapTool}>
                                <MaterialDesignIcons name="minus" size={24} color={COLORS.rdText} />
                            </Pressable>
                            <Pressable onPress={() => { setSelectedId(null); mapRef.current?.showAll() }} accessibilityRole="button" accessibilityLabel="Show all farms" style={styles.mapTool}>
                                <MaterialDesignIcons name="fit-to-screen-outline" size={24} color={COLORS.rdText} />
                            </Pressable>
                        </View>
                        <Pressable onPress={locate} accessibilityRole="button" accessibilityLabel="My location" style={styles.mapToolRound}>
                            <MaterialDesignIcons name="crosshairs-gps" size={24} color={COLORS.rdText} />
                        </Pressable>
                    </View>
                </View>
            </View>

            {/* Expected next harvest and Log harvest, clear of the Scan button below */}
            <View style={[styles.sheet, { paddingBottom: TAB_SCAN_RISE + 8 }]}>
                <View style={styles.sheetHandle} />
                <Pressable
                    onPress={() => selected
                        ? navigation.navigate('FarmDetails', { farmId: selected.farm.id })
                        : navigation.navigate('Farms')}
                    accessibilityRole="button"
                    accessibilityHint={selected ? 'Opens the farm' : 'Opens the estimate for each farm'}
                    style={{ gap: 8 }}
                >
                    <View style={styles.sheetTitleRow}>
                        <Text style={styles.sheetTitle} numberOfLines={1}>
                            {`Expected next harvest${selected ? ` · ${selected.farm.name}` : ''}${expected.end ? ` · by ${monthYear(expected.end)}` : ''}`}
                        </Text>
                        <MaterialDesignIcons name="chevron-right" size={18} color={COLORS.rdText} />
                    </View>
                    <View style={styles.sheetVarieties}>
                        {VARIETIES.filter(({ key }) => expected.varietiesGrown.has(key) || expected.byVariety[key]).map(({ key, name, color }) => {
                            const range = expected.byVariety[key]
                            return (
                                <View key={key} style={styles.sheetVariety}>
                                    <View style={styles.sheetVarietyLabel}>
                                        <View style={[styles.dot, { backgroundColor: color }]} />
                                        <Text style={roasterStyles.bodySecondary}>{name}</Text>
                                    </View>
                                    {range ? (
                                        <Text style={styles.sheetFigure} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                                            {`${range.low.toLocaleString()}–${range.high.toLocaleString()}`}
                                            <Text style={styles.summaryUnit}>{' kg'}</Text>
                                        </Text>
                                    ) : (
                                        <Text style={styles.sheetFigureWaiting}>No estimate yet</Text>
                                    )}
                                </View>
                            )
                        })}
                    </View>
                    <Text style={styles.sheetNote}>{sheetNote}</Text>
                </Pressable>
                <ActionButton
                    label="Log harvest"
                    icon="basket-outline"
                    tone="brand"
                    shape="pill"
                    height={56}
                    onPress={() => navigation.navigate('HarvestForm', selected
                        ? { harvestId: '', farmId: selected.farm.id }
                        : { harvestId: '' })}
                />
            </View>
        </View>
    )
}
