import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Snackbar } from 'react-native-paper';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ActionButton from '../../components/common/ActionButton';
import AsyncState from '../../components/common/AsyncState';
import ScreenHeader from '../../components/common/ScreenHeader';
import StackTabBar from '../../components/navigation/StackTabBar';
import ConfirmVarietySheet from '../../components/trees/ConfirmVarietySheet';
import UnconfirmedTreeRow, { RowState } from '../../components/trees/UnconfirmedTreeRow';
import { useTreesToConfirm } from '../../hooks/useTreesToConfirm';
import { confirmTreeVariety, undoTreeVariety } from '../../services/gis/getCoffeeMarkers';
import { describeApiError } from '../../utils/apiErrorMessage';
import { COLORS } from '../../styles/theme';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { treesToConfirmStyles as styles } from '../../styles/farm/treesToConfirmStyle';
import { CoffeeTree } from '../../types/GISTypes';
import { Farm } from '../../types/FarmTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { treeLabel } from '../../utils/treeDisplayId';
import { aiPick, groupTreesToConfirm } from '../../utils/treesToConfirm';

type Nav = StackNavigationProp<RootStackParams, 'TreesToConfirm'>
type Variety = CoffeeTree['coffeeType']

const IDLE: RowState = { kind: 'idle' }

/**
 * Trees to confirm (Figma 667:1751), opened from the Farms tab's "N trees to
 * confirm" row. Owner only. Every tree whose variety is still the AI's guess,
 * by farm, least sure first, so the trees that most need checking come
 * first. Farm chips filter it. A confirmed row stays on the list with Undo
 * until the owner leaves, so a slip is one tap to take back (user control and
 * freedom); the count above drops straight away (visibility of system status).
 */
export default function TreesToConfirmScreen() {
    const navigation = useNavigation<Nav>()
    const { data, loading, error, reload } = useTreesToConfirm()
    const [farmFilter, setFarmFilter] = useState<string | null>(null)
    const [rows, setRows] = useState<Record<string, RowState>>({})
    // The trees as they were before this screen confirmed them, so Undo can put them back
    const [before, setBefore] = useState<Record<string, CoffeeTree>>({})
    // Farms' next free tree numbers move on when a confirm changes a code
    const [farmPatches, setFarmPatches] = useState<Record<string, Partial<Farm>>>({})
    const [sheetTree, setSheetTree] = useState<CoffeeTree | null>(null)
    const [sheetSaving, setSheetSaving] = useState(false)
    const [notice, setNotice] = useState<string | null>(null)

    const farms = useMemo(
        () => (data?.farms ?? []).map((farm) => ({ ...farm, ...farmPatches[farm.id] })),
        [data, farmPatches],
    )
    const trees = data?.trees ?? []
    const rowOf = (tree: CoffeeTree) => rows[String(tree.id)] ?? IDLE
    const remaining = trees.filter((tree) => rowOf(tree).kind !== 'done')
    const groups = groupTreesToConfirm(farms, trees)
    const shown = farmFilter ? groups.filter((group) => group.farm.id === farmFilter) : groups
    const remainingOn = (farmId: string) => remaining.filter((tree) => String(tree.farmId) === farmId).length

    const setRow = (tree: CoffeeTree, state: RowState) => setRows((current) => ({ ...current, [String(tree.id)]: state }))

    async function confirm(tree: CoffeeTree, variety: Variety): Promise<boolean> {
        try {
            const after = await confirmTreeVariety(tree, variety)
            const codeChanged = after.displayId !== tree.displayId
            setBefore((current) => ({ ...current, [String(tree.id)]: tree }))
            setRow(tree, { kind: 'done', after, codeChanged })
            if (codeChanged) {
                const farm = farms.find((entry) => entry.id === String(tree.farmId))
                const key = variety === 'robusta' ? 'nextRobustaNumber' : 'nextArabicaNumber'
                if (farm?.[key]) setFarmPatches((current) => ({ ...current, [farm.id]: { ...current[farm.id], [key]: farm[key]! + 1 } }))
            }
            return true
        } catch (cause) {
            setNotice(describeApiError(cause, {}, `Couldn't confirm ${treeLabel(tree)}. Check your connection and try again.`))
            return false
        }
    }

    async function quickConfirm(tree: CoffeeTree) {
        const pick = aiPick(tree)
        if (!pick) return
        setRow(tree, { kind: 'busy' })
        if (!(await confirm(tree, pick.variety))) setRow(tree, IDLE)
    }

    async function confirmFromSheet(variety: Variety) {
        if (!sheetTree) return
        setSheetSaving(true)
        const ok = await confirm(sheetTree, variety)
        setSheetSaving(false)
        if (ok) setSheetTree(null)
    }

    async function undo(tree: CoffeeTree) {
        const state = rowOf(tree)
        const original = before[String(tree.id)] ?? tree
        setRow(tree, { kind: 'busy' })
        try {
            await undoTreeVariety(original)
            setRow(tree, IDLE)
        } catch (cause) {
            setRow(tree, state)
            setNotice(describeApiError(cause, {}, `Couldn't undo ${treeLabel(tree)}. Check your connection and try again.`))
        }
    }

    function openTree(tree: CoffeeTree) {
        const state = rowOf(tree)
        navigation.navigate('TreeDetails', { tree: state.kind === 'done' ? state.after : tree })
    }

    const intro = remaining.length > 0
        ? `${remaining.length} ${remaining.length === 1 ? 'tree only has' : 'trees only have'} an AI guess. Confirm the ones you know for sure. The rest can wait; they count as the likelier variety meanwhile.`
        : 'Every tree is confirmed. Undo any you got wrong below.'

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="Trees to confirm" left="back" onLeftPress={() => navigation.goBack()} align="left" variant="appBar" />
            <ScrollView contentContainerStyle={styles.body}>
                <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                    {trees.length === 0 ? (
                        <View style={styles.empty}>
                            <MaterialDesignIcons name="check-decagram-outline" size={48} color={COLORS.rdPrimary} />
                            <Text style={styles.emptyTitle} accessibilityRole="header">Every tree is confirmed</Text>
                            <Text style={styles.emptyDetail}>Trees you add with "Not sure" will show up here, so you can confirm them later.</Text>
                            <ActionButton label="Back to your farms" tone="brandOutline" shape="pill" height={48} onPress={() => navigation.goBack()} />
                        </View>
                    ) : (
                        <>
                            <Text style={styles.intro}>{intro}</Text>
                            {groups.length > 1 && (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                                    <FilterChip label={`All farms · ${remaining.length}`} selected={farmFilter === null} onPress={() => setFarmFilter(null)} />
                                    {groups.map(({ farm }) => (
                                        <FilterChip
                                            key={farm.id}
                                            label={`${farm.name} · ${remainingOn(farm.id)}`}
                                            selected={farmFilter === farm.id}
                                            onPress={() => setFarmFilter(farm.id)}
                                        />
                                    ))}
                                </ScrollView>
                            )}
                            <View style={styles.sortNote}>
                                <MaterialDesignIcons name="swap-vertical" size={18} color={COLORS.rdTextSecondary} />
                                <Text style={styles.sortLabel}>Least sure first</Text>
                            </View>
                            {shown.map(({ farm, trees: farmTrees }) => (
                                <View key={farm.id} style={styles.group}>
                                    <View style={styles.groupHeader}>
                                        <Text style={styles.groupName} accessibilityRole="header">{farm.code ? `${farm.name} · ${farm.code}` : farm.name}</Text>
                                        <Text style={styles.groupCount}>{`${farmTrees.length} ${farmTrees.length === 1 ? 'tree' : 'trees'}`}</Text>
                                    </View>
                                    {farmTrees.map((tree) => (
                                        <UnconfirmedTreeRow
                                            key={tree.id}
                                            tree={tree}
                                            state={rowOf(tree)}
                                            onOpen={() => openTree(tree)}
                                            onQuickConfirm={() => quickConfirm(tree)}
                                            onChoose={() => setSheetTree(tree)}
                                            onUndo={() => undo(tree)}
                                        />
                                    ))}
                                </View>
                            ))}
                        </>
                    )}
                </AsyncState>
            </ScrollView>
            <StackTabBar active="Farms" />

            <ConfirmVarietySheet
                tree={sheetTree}
                farm={farms.find((farm) => farm.id === String(sheetTree?.farmId))}
                saving={sheetSaving}
                onConfirm={confirmFromSheet}
                onDismiss={() => { if (!sheetSaving) setSheetTree(null) }}
            />
            <Snackbar visible={notice !== null} onDismiss={() => setNotice(null)} duration={Snackbar.DURATION_MEDIUM} style={styles.snackbar}>
                {notice ?? ''}
            </Snackbar>
        </View>
    )
}

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
    return (
        <Pressable
            onPress={onPress}
            style={[styles.chip, selected && styles.chipSelected]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            hitSlop={{ top: 4, bottom: 4 }}
        >
            <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>{label}</Text>
        </Pressable>
    )
}
