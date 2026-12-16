import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import GetLocation from 'react-native-get-location';
import ActionButton from '../../components/common/ActionButton';
import { TAB_SCAN_RISE } from '../../components/common/ActionBar';
import ChoiceDialog from '../../components/common/ChoiceDialog';
import DateWheelPicker, { WheelValue } from '../../components/common/DateWheelPicker';
import FormField from '../../components/common/FormField';
import StepProgress from '../../components/common/StepProgress';
import LocationMarker from '../../components/farm/LocationMarker';
import Map from '../../components/farm/Map';
import StackTabBar, { TabName, useGoToTab } from '../../components/navigation/StackTabBar';
import { useFarms } from '../../hooks/useFarms';
import { useMapStyle } from '../../hooks/useMapStyle';
import { createFarm } from '../../services/farms/getFarms';
import { SetupTree, clearSetupTrees, getSetupTrees, removeSetupTree, subscribeSetupTrees } from '../../services/drafts/setupTrees';
import { createCoffeeTree, queueNewTree } from '../../services/gis/getCoffeeMarkers';
import { uploadTreePhoto } from '../../services/photos/photoStorage';
import { getConnectivity } from '../../services/offline/connectivity';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { getAddressForCoordinates } from '../../services/gis/geocoding';
import { saveHarvest } from '../../services/harvest/getHarvests';
import { COLORS, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY } from '../../styles/theme';
import { emptyFarm } from '../../types/FarmTypes';
import { emptyHarvestRecord, HarvestRecord } from '../../types/HarvestTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { describeApiError } from '../../utils/apiErrorMessage';
import { farmSeasons } from '../../utils/harvestSeasons';
import { toIsoDate } from '../../utils/isoDate';
import { MIN_HARVEST_KG, parseKg } from '../../utils/parseKg';
import { FARM_NAME_MAX } from './FarmFormScreen';
import { MAX_HARVEST_KG } from '../home/HarvestFormScreen';

type SetupRoute = RouteProp<RootStackParams, 'FarmSetup'>
type SetupNav = StackNavigationProp<RootStackParams, 'FarmSetup'>

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const STEP_LABELS = { 1: 'Farm details', 2: 'Trees', 3: 'Past harvests', 4: 'Check and save' } as const

// Each past harvest has its kg per variety (Figma 539:251, Nov 12)
type PastHarvest = { key: number; month: number | null; year: number | null; arabicaKg: string; robustaKg: string }

function isoFor(row: PastHarvest): string | null {
    if (row.month === null || row.year === null) return null
    const mid = `${row.year}-${String(row.month + 1).padStart(2, '0')}-15`
    const today = toIsoDate(new Date())
    return mid > today ? today : mid
}

/**
 * Adding a farm in four steps (Figma redesign row 6; user feedback: "initial
 * farm setup ... use next button for the next steps", "manual input of past
 * yields (optional)"):
 * 1. Farm details: the name and location, everything required, on one page.
 * 2. Trees: optional; adding them opens Add tree once the farm is saved.
 * 3. Past harvests: optional, a month, a year and kg each, so the harvest
 *    estimate can show without waiting for new seasons.
 * 4. Check and save, with Change on each line and the visibility agreement.
 * Edit farm keeps its one-page form.
 */
export default function FarmSetupScreen() {
    const navigation = useNavigation<SetupNav>()
    const goToTab = useGoToTab()
    const { pickedCoordinates } = (useRoute<SetupRoute>().params ?? {}) as { pickedCoordinates?: [number, number] }
    const { data: farms } = useFarms()
    const { mapStyle } = useMapStyle('Satellite Map')

    const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
    const [name, setName] = useState('')
    const [coordinates, setCoordinates] = useState<[number, number] | null>(null)
    const [address, setAddress] = useState('')
    const [locating, setLocating] = useState(true)
    const [locationNote, setLocationNote] = useState<string | null>(null)
    // Trees added in step 2 (required): kept on the phone until the farm is saved
    const [setupTrees, setSetupTrees] = useState<SetupTree[]>(getSetupTrees())
    useEffect(() => {
        clearSetupTrees()
        const unsubscribe = subscribeSetupTrees(setSetupTrees)
        return () => { unsubscribe(); clearSetupTrees() }
    }, [])
    const arabicaCount = setupTrees.filter((tree) => tree.coffeeType === 'arabica').length
    const robustaCount = setupTrees.length - arabicaCount
    const [rows, setRows] = useState<PastHarvest[]>([])
    const [wheelFor, setWheelFor] = useState<number | null>(null)
    const [agreed, setAgreed] = useState(false)
    const [tried, setTried] = useState<Record<number, boolean>>({})
    const [saving, setSaving] = useState(false)
    const [saveError, setSaveError] = useState<string | null>(null)
    const [leaving, setLeaving] = useState<null | { tab?: TabName }>(null)

    function place(spot: [number, number], note: string | null) {
        setCoordinates(spot)
        setLocationNote(note)
        getAddressForCoordinates(spot).then((found) => setAddress(found ?? '')).catch(() => setAddress(''))
    }

    // The farm starts where the phone is: most owners set up standing on it
    useEffect(() => {
        GetLocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 30000 })
            .then((location) => place([location.longitude, location.latitude], 'Your current location'))
            .catch(() => setLocationNote(null))
            .finally(() => setLocating(false))
    }, [])

    useEffect(() => {
        if (pickedCoordinates) place(pickedCoordinates, null)
    }, [pickedCoordinates])

    const trimmed = name.trim()
    const duplicate = (farms ?? []).some((farm) => farm.name.trim().toLowerCase() === trimmed.toLowerCase())
    const step1 = {
        name: !trimmed ? 'Enter the farm name.' : duplicate ? 'You already have a farm with this name. Use another name.' : undefined,
        location: !coordinates ? 'Add the farm location. Tap Change and tap the map where your farm is.' : undefined,
    }
    const rowProblems = rows.map((row) => {
        const a = parseKg(row.arabicaKg)
        const r = parseKg(row.robustaKg)
        const bad = (row.arabicaKg.trim() && a === null) || (row.robustaKg.trim() && r === null)
        const kg = (a ?? 0) + (r ?? 0)
        return {
            when: row.month === null ? 'Pick the month and year.' : undefined,
            kg: bad ? 'Numbers only.' : kg < MIN_HARVEST_KG ? 'Enter the kg of at least one variety.' : kg > MAX_HARVEST_KG ? `${MAX_HARVEST_KG.toLocaleString()} kg at most.` : undefined,
        }
    })
    const rowsInvalid = rowProblems.some((problem) => problem.when || problem.kg)

    // The seasons these past harvests make, with the app's own rule
    const asRecords: HarvestRecord[] = rows.flatMap((row) => {
        const iso = isoFor(row)
        const kg = (parseKg(row.arabicaKg) ?? 0) + (parseKg(row.robustaKg) ?? 0)
        return iso && kg > 0 ? [{
            ...emptyHarvestRecord(), id: String(row.key), farmId: 'new', harvestDate: iso,
            quantity: String(Math.round(kg * 100) / 100), arabicaKg: row.arabicaKg.trim(), robustaKg: row.robustaKg.trim(),
        }] : []
    })
    const seasons = farmSeasons(asRecords, 'new')
    // "A 140 · R 280 kg" for a season's records
    const seasonSplit = (records: HarvestRecord[]) => {
        const a = Math.round(records.reduce((sum, record) => sum + (parseKg(record.arabicaKg) ?? 0), 0))
        const r = Math.round(records.reduce((sum, record) => sum + (parseKg(record.robustaKg) ?? 0), 0))
        return `A ${a.toLocaleString()} · R ${r.toLocaleString()} kg`
    }
    const totalKg = Math.round(asRecords.reduce((sum, record) => sum + (parseKg(record.quantity) ?? 0), 0))
    const hasWork = Boolean(trimmed || rows.length || setupTrees.length)

    function next() {
        setTried((current) => ({ ...current, [step]: true }))
        if (step === 1 && (step1.name || step1.location)) return
        // Robe, Nov 12: a farm is set up with its trees, at least one
        if (step === 2 && setupTrees.length === 0) return
        if (step === 3 && rowsInvalid) return
        setStep((step + 1) as 2 | 3 | 4)
    }

    useFocusEffect(useCallback(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            if (step > 1) { setStep((step - 1) as 1 | 2 | 3); return true }
            if (hasWork) { setLeaving({}); return true }
            return false
        })
        return () => sub.remove()
    }, [step, hasWork]))

    function requestLeave(tab?: TabName) {
        if (!hasWork) return tab ? goToTab(tab) : navigation.goBack()
        setLeaving({ tab })
    }

    async function saveFarm() {
        setTried((current) => ({ ...current, 4: true }))
        if (step1.name || step1.location) { setStep(1); return }
        if (setupTrees.length === 0) { setStep(2); return }
        if (rowsInvalid) { setStep(3); return }
        if (!agreed) return
        setSaving(true)
        setSaveError(null)
        try {
            const farm = await createFarm({ ...emptyFarm(), name: trimmed, address, coordinates: coordinates ?? undefined })
            // Past harvests go in as harvest records of the new farm
            for (const record of asRecords) {
                await saveHarvest({ ...record, id: '', farmId: farm.id, farmName: farm.name, harvestTime: '' })
            }
            // The trees added in step 2, each with its photos when photo storage is set up
            for (const tree of setupTrees) {
                const details = { name: '', coffeeType: tree.coffeeType, datePlanted: tree.datePlanted, coordinates: tree.coordinates, leafAttributes: [] }
                if (getConnectivity() === 'offline') {
                    await queueNewTree(farm.id, farm.name, details as never, { tree: tree.treePhotoUri, leaf: tree.leafPhotoUri })
                    continue
                }
                let treePhotoPath: string | undefined
                let leafPhotoPath: string | undefined
                try {
                    [treePhotoPath, leafPhotoPath] = await Promise.all([
                        tree.treePhotoUri ? uploadTreePhoto(farm.id, tree.treePhotoUri, 'tree') : undefined,
                        tree.leafPhotoUri ? uploadTreePhoto(farm.id, tree.leafPhotoUri, 'leaf') : undefined,
                    ])
                } catch {
                    // No photo storage on this server (or a dropped upload): the tree still saves
                }
                await createCoffeeTree(farm.id, { ...details, treePhotoPath, leafPhotoPath })
            }
            clearSetupTrees()
            navigation.replace('FarmDetails', { farmId: farm.id })
        } catch (cause) {
            setSaveError(describeApiError(cause, { name: 'Farm name' }, "Couldn't save the farm. Check your connection and try again."))
        } finally {
            setSaving(false)
        }
    }

    const footer = step === 1 ? (
        <ActionButton label="Next" icon="arrow-right" tone="brand" shape="pill" height={56} onPress={next} />
    ) : step === 4 ? (
        <View style={styles.row}>
            <View style={styles.back}><ActionButton label="Back" icon="arrow-left" tone="brandOutline" shape="pill" height={56} onPress={() => setStep(3)} /></View>
            <View style={styles.grow}><ActionButton label="Save farm" icon="check" tone="brand" shape="pill" height={56} onPress={saveFarm} loading={saving} /></View>
        </View>
    ) : (
        <View style={styles.row}>
            <View style={styles.back}>
                {step === 2 ? (
                    <ActionButton label="Back" icon="arrow-left" tone="brandOutline" shape="pill" height={56} onPress={() => setStep(1)} />
                ) : (
                    <ActionButton label="Skip" tone="brandOutline" shape="pill" height={56} onPress={() => {
                        setRows([])
                        setStep(4)
                    }} />
                )}
            </View>
            <View style={styles.grow}><ActionButton label="Next" icon="arrow-right" tone="brand" shape="pill" height={56} onPress={next} disabled={step === 2 && setupTrees.length === 0} /></View>
        </View>
    )

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Pressable onPress={() => (step > 1 ? setStep((step - 1) as 1 | 2 | 3) : requestLeave())} accessibilityRole="button" accessibilityLabel={step > 1 ? 'Back' : 'Close'} hitSlop={12} style={styles.close}>
                    <MaterialDesignIcons name={step > 1 ? 'arrow-left' : 'close'} size={24} color={COLORS.rdText} />
                </Pressable>
                <Text style={styles.title}>Add your farm</Text>
            </View>
            <View style={styles.progress}><StepProgress step={step} total={4} label={STEP_LABELS[step]} /></View>

            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
                {step === 1 && (
                    <>
                        <Text style={styles.heading}>Your farm</Text>
                        <FormField label="Farm name" required error={tried[1] ? step1.name : undefined} helper="A farm code (like OF-01) is made for you.">
                            <TextInput
                                value={name}
                                onChangeText={setName}
                                maxLength={FARM_NAME_MAX}
                                placeholder="For example Oval Farm"
                                placeholderTextColor={COLORS.rdTextSecondary}
                                style={[styles.input, tried[1] && step1.name ? styles.invalid : null]}
                                accessibilityLabel="Farm name"
                            />
                        </FormField>
                        <FormField label="Farm location" required error={tried[1] ? step1.location : undefined}>
                            <View style={[styles.locationCard, tried[1] && step1.location ? styles.invalid : null]}>
                                <View style={styles.miniMap} pointerEvents="none">
                                    {coordinates ? (
                                        // Absolute fill: inside the centred box the map shrank to a sliver
                                        <View style={StyleSheet.absoluteFill}>
                                            <Map key={coordinates.join(',')} mapStyle={mapStyle} centre={coordinates} zoom={16} interactive={false}>
                                                <LocationMarker coordinate={coordinates} />
                                            </Map>
                                        </View>
                                    ) : (
                                        <Text style={styles.muted}>{locating ? 'Finding where you are…' : 'No location yet'}</Text>
                                    )}
                                </View>
                                <View style={styles.locationRow}>
                                    <View style={styles.grow}>
                                        <Text style={styles.value} numberOfLines={2}>{address || (coordinates ? 'Location set' : 'Not set')}</Text>
                                        {locationNote && <Text style={styles.muted}>{locationNote}</Text>}
                                    </View>
                                    <Pressable
                                        onPress={() => navigation.navigate('ChooseLocation', { farmId: '', coordinates: coordinates ?? undefined, returnTo: 'FarmSetup' })}
                                        accessibilityRole="button"
                                        accessibilityLabel="Change farm location"
                                        hitSlop={12}
                                        style={styles.change}
                                    >
                                        <Text style={styles.link}>Change</Text>
                                    </Pressable>
                                </View>
                            </View>
                        </FormField>
                    </>
                )}

                {step === 2 && (
                    <>
                        <MaterialDesignIcons name="pine-tree" size={32} color={COLORS.rdPrimary} />
                        <Text style={styles.heading}>Add your trees</Text>
                        <Text style={styles.muted}>Required: add at least one tree. For each: a photo of the tree, then a leaf, then its spot on the map. The farm outline is drawn around your trees.</Text>
                        <View style={styles.card}>
                            <Text style={styles.value}>
                                {setupTrees.length === 0
                                    ? 'No trees added yet'
                                    : `${setupTrees.length} ${setupTrees.length === 1 ? 'tree' : 'trees'} added · ${arabicaCount} Arabica · ${robustaCount} Robusta`}
                            </Text>
                            {setupTrees.map((tree, index) => (
                                <View key={tree.key} style={styles.treeRow}>
                                    <View style={[styles.treeDot, { backgroundColor: tree.coffeeType === 'arabica' ? COLORS.rdArabica : COLORS.rdRobusta }]} />
                                    <View style={styles.grow}>
                                        <Text style={styles.value}>{`Tree ${index + 1} · ${tree.coffeeType === 'arabica' ? 'Arabica' : 'Robusta'}`}</Text>
                                        <Text style={styles.muted}>{formatCoordinates(tree.coordinates)}</Text>
                                    </View>
                                    <Pressable
                                        onPress={() => removeSetupTree(tree.key)}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Remove tree ${index + 1}`}
                                        style={styles.removeTree}
                                    >
                                        <MaterialDesignIcons name="trash-can-outline" size={22} color={COLORS.rdTextSecondary} />
                                    </Pressable>
                                </View>
                            ))}
                            <ActionButton
                                label={setupTrees.length === 0 ? 'Add a tree' : 'Add another tree'}
                                icon="plus"
                                tone={setupTrees.length === 0 ? 'brand' : 'brandOutline'}
                                shape="pill"
                                height={48}
                                onPress={() => navigation.navigate('AddTree', { setup: { name: trimmed, coordinates: coordinates ?? undefined } })}
                            />
                        </View>
                        {tried[2] && setupTrees.length === 0 && <Text style={styles.error}>Add at least one tree to go on.</Text>}
                    </>
                )}

                {step === 3 && (
                    <>
                        <Text style={styles.heading}>Past harvests</Text>
                        <Text style={styles.muted}>Optional. Add what you remember so the harvest estimate can start sooner.</Text>
                        {rows.map((row, index) => (
                            <View key={row.key} style={styles.pastCard}>
                            <View style={styles.pastRow}>
                                <View style={styles.grow}>
                                    <Text style={styles.fieldLabel}>Month and year</Text>
                                    <Pressable
                                        onPress={() => setWheelFor(row.key)}
                                        style={[styles.input, styles.pickRow, tried[3] && rowProblems[index].when ? styles.invalid : null]}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Past harvest ${index + 1} month and year`}
                                    >
                                        <Text style={row.month === null ? styles.placeholder : styles.value}>
                                            {row.month === null || row.year === null ? 'Pick' : `${MONTHS[row.month]} ${row.year}`}
                                        </Text>
                                        <MaterialDesignIcons name="calendar-blank-outline" size={20} color={COLORS.rdText} />
                                    </Pressable>
                                    {tried[3] && rowProblems[index].when && <Text style={styles.error}>{rowProblems[index].when}</Text>}
                                </View>
                                <Pressable
                                    onPress={() => setRows((list) => list.filter((item) => item.key !== row.key))}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Remove past harvest ${index + 1}`}
                                    style={styles.remove}
                                >
                                    <MaterialDesignIcons name="trash-can-outline" size={22} color={COLORS.rdTextSecondary} />
                                </Pressable>
                            </View>
                            <View style={styles.pastKgRow}>
                                {(['arabicaKg', 'robustaKg'] as const).map((field) => (
                                    <View key={field} style={styles.grow}>
                                        <Text style={styles.fieldLabel}>{field === 'arabicaKg' ? 'Arabica' : 'Robusta'}</Text>
                                        <View style={[styles.input, styles.pickRow, tried[3] && rowProblems[index].kg ? styles.invalid : null]}>
                                            <TextInput
                                                value={row[field]}
                                                onChangeText={(text) => setRows((list) => list.map((item) => item.key === row.key
                                                    ? { ...item, [field]: text.replace(/[^0-9.,]/g, '').replace(/([.,].*)[.,]/g, '$1') } : item))}
                                                keyboardType="decimal-pad"
                                                maxLength={9}
                                                placeholder="0"
                                                placeholderTextColor={COLORS.rdTextSecondary}
                                                style={styles.kgInput}
                                                accessibilityLabel={`Past harvest ${index + 1} ${field === 'arabicaKg' ? 'Arabica' : 'Robusta'} in kg`}
                                            />
                                            <Text style={styles.muted}>kg</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>
                            {tried[3] && rowProblems[index].kg && <Text style={styles.error}>{rowProblems[index].kg}</Text>}
                            </View>
                        ))}
                        <ActionButton
                            label={rows.length ? 'Add another harvest' : 'Add a past harvest'}
                            icon="plus"
                            tone="brandOutline"
                            shape="pill"
                            height={48}
                            onPress={() => setRows((list) => [...list, { key: Date.now(), month: null, year: null, arabicaKg: '', robustaKg: '' }])}
                        />
                        {seasons.length > 0 && (
                            <View style={styles.info}>
                                <MaterialDesignIcons name="information-outline" size={18} color={COLORS.rdText} />
                                <Text style={[styles.muted, styles.grow]}>
                                    {`Harvests less than 3 months apart count as one season. You have ${seasons.length} ${seasons.length === 1 ? 'season' : 'seasons'}: `
                                        + seasons.map((season) => `${MONTHS[Number(season.start.slice(5, 7)) - 1]} ${season.start.slice(0, 4)} (${seasonSplit(season.records)})`).join(', ')
                                        + (seasons.length >= 2 ? '. Arabica and Robusta each get an estimate.' : '. With 2 seasons, Arabica and Robusta each get an estimate.')}
                                </Text>
                            </View>
                        )}
                    </>
                )}

                {step === 4 && (
                    <>
                        <Text style={styles.heading}>Check your farm</Text>
                        <View style={styles.card}>
                            <Line icon="pencil-outline" label="Farm name" value={trimmed || 'Missing'} onChange={() => setStep(1)} />
                            <Line icon="map-marker-outline" label="Location" value={address || (coordinates ? 'Location set' : 'Missing')} onChange={() => setStep(1)} />
                            <Line icon="pine-tree" label="Trees" value={`${setupTrees.length} ${setupTrees.length === 1 ? 'tree' : 'trees'} · ${arabicaCount} Arabica · ${robustaCount} Robusta`} onChange={() => setStep(2)} />
                            <Line icon="basket-outline" label="Past harvests" value={asRecords.length ? `${asRecords.length} ${asRecords.length === 1 ? 'harvest' : 'harvests'} · ${seasons.length} ${seasons.length === 1 ? 'season' : 'seasons'} · ${totalKg.toLocaleString()} kg` : 'None'} onChange={() => setStep(3)} />
                        </View>
                        <Pressable onPress={() => setAgreed((value) => !value)} style={styles.consent} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
                            <MaterialDesignIcons name={agreed ? 'checkbox-marked' : 'checkbox-blank-outline'} size={28} color={agreed ? COLORS.rdPrimary : tried[4] ? COLORS.dangerInk : COLORS.rdBorder} />
                            <Text style={[styles.value, styles.grow]}>Anyone using the app can see this farm's location, tree photos and my contact details.</Text>
                        </Pressable>
                        {tried[4] && !agreed && <Text style={styles.error}>Tick the box to agree before saving the farm.</Text>}
                        {saveError && <Text style={styles.error}>{saveError}</Text>}
                    </>
                )}
            </ScrollView>

            <View style={styles.footer}>{footer}</View>
            <StackTabBar active="Farms" onTabPress={(tab) => requestLeave(tab)} />

            <DateWheelPicker
                visible={wheelFor !== null}
                title="When was it harvested?"
                mode="month"
                value={(() => {
                    const row = rows.find((item) => item.key === wheelFor)
                    return row && row.month !== null && row.year !== null ? { year: row.year, month: row.month, day: 15 } : null
                })()}
                onCancel={() => setWheelFor(null)}
                onConfirm={(value: WheelValue) => {
                    setRows((list) => list.map((item) => item.key === wheelFor ? { ...item, month: value.month, year: value.year } : item))
                    setWheelFor(null)
                }}
            />
            <ChoiceDialog
                visible={leaving !== null}
                icon="help-circle-outline"
                title="Leave farm setup?"
                message="The farm isn't saved yet. If you leave now, what you typed is lost."
                onDismiss={() => setLeaving(null)}
                choices={[
                    { label: 'Keep setting up', onPress: () => setLeaving(null) },
                    { label: 'Discard and leave', kind: 'danger', onPress: () => { const tab = leaving?.tab; setLeaving(null); if (tab) goToTab(tab); else navigation.goBack() } },
                ]}
            />
        </View>
    )
}

function Line({ icon, label, value, onChange }: { icon: string; label: string; value: string; onChange: () => void }) {
    return (
        <View style={styles.line}>
            <MaterialDesignIcons name={icon as never} size={20} color={COLORS.rdTextSecondary} />
            <View style={styles.grow}>
                <Text style={styles.fieldLabel}>{label}</Text>
                <Text style={styles.value}>{value}</Text>
            </View>
            <Pressable onPress={onChange} accessibilityRole="button" accessibilityLabel={`Change ${label.toLowerCase()}`} hitSlop={12} style={styles.change}>
                <Text style={styles.link}>Change</Text>
            </Pressable>
        </View>
    )
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: COLORS.rdSurface },
    grow: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: RD_SHAPE.gutter, paddingTop: 12, paddingBottom: 8 },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    title: { fontFamily: TYPOGRAPHY.displayFamily, fontWeight: TYPOGRAPHY.displayWeight, fontSize: 22, lineHeight: 28, color: COLORS.rdText },
    progress: { paddingHorizontal: RD_SHAPE.gutter },
    body: { padding: RD_SHAPE.gutter, gap: 12 },
    heading: { ...TEXT_STYLES.titleSmall, fontSize: 18, color: COLORS.rdText },
    input: { minHeight: 52, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.rdBorder, backgroundColor: COLORS.rdCard, ...TEXT_STYLES.body, fontSize: 16, color: COLORS.rdText },
    invalid: { borderWidth: 2, borderColor: COLORS.dangerInk },
    locationCard: { borderRadius: 12, borderWidth: 1, borderColor: COLORS.rdBorder, overflow: 'hidden', backgroundColor: COLORS.rdCard },
    miniMap: { height: 120, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.rdContainerHigh },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
    value: { ...TEXT_STYLES.body, fontSize: 15, color: COLORS.rdText },
    placeholder: { ...TEXT_STYLES.body, fontSize: 15, color: COLORS.rdTextSecondary },
    muted: { ...TEXT_STYLES.body, color: COLORS.rdTextSecondary },
    change: { minHeight: 44, justifyContent: 'center' },
    link: { ...TEXT_STYLES.labelMedium, color: COLORS.rdPrimary },
    card: { gap: 8, padding: 14, borderRadius: RD_SHAPE.card, backgroundColor: COLORS.rdCard },
    pastRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    fieldLabel: { ...TEXT_STYLES.labelMedium, fontSize: 13, color: COLORS.rdTextSecondary, paddingBottom: 4 },
    pickRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    pastCard: { gap: 10, padding: 14, borderRadius: RD_SHAPE.card, borderWidth: 1, borderColor: COLORS.rdBorderSubtle, backgroundColor: COLORS.rdCard },
    pastKgRow: { flexDirection: 'row', gap: 12, paddingRight: 52 },
    kgInput: { flex: 1, ...TEXT_STYLES.body, fontSize: 16, color: COLORS.rdText, paddingVertical: 0 },
    treeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
    treeDot: { width: 10, height: 10, borderRadius: 5 },
    removeTree: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    remove: { width: 44, height: 44, marginTop: 26, alignItems: 'center', justifyContent: 'center' },
    info: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 12, backgroundColor: COLORS.rdPrimaryContainer },
    line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
    consent: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 48 },
    error: { ...TEXT_STYLES.body, color: COLORS.dangerInk },
    // Clear of the Scan button, which rises out of the tab bar below
    footer: { paddingHorizontal: RD_SHAPE.gutter, paddingTop: 8, paddingBottom: 8 + TAB_SCAN_RISE },
    row: { flexDirection: 'row', gap: 8 },
    back: { flexBasis: 120 },
})
