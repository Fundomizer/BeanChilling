import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY } from '../../styles/theme';
import { farmFormStyles } from '../../styles/farm/farmFormStyle';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import FormScreen from '../../components/common/FormScreen';
import DeleteBarAction from '../../components/common/DeleteBarAction';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import PendingNotice from '../../components/common/PendingNotice';
import StepProgress from '../../components/common/StepProgress';
import DateWheelPicker, { WheelValue } from '../../components/common/DateWheelPicker';
import AppDropdown from '../../components/wrappers/AppDropdown';
import ChoiceDialog from '../../components/common/ChoiceDialog';
import StackTabBar, { TabName, useGoToTab } from '../../components/navigation/StackTabBar';
import { TAB_SCAN_RISE } from '../../components/common/ActionBar';
import { useHarvestRecord } from '../../hooks/useHarvestRecord';
import { useFarms } from '../../hooks/useFarms';
import { useHarvests } from '../../hooks/useHarvests';
import { RootStackParams } from '../../types/navigationTypes';
import { formatClock, formatDateTime, formatLongDate } from '../../utils/formatHarvestDate';
import { toIsoDate } from '../../utils/isoDate';
import { discardChange, pendingChangeFor } from '../../services/offline/sync';
import { confirmDestructive } from '../../utils/confirmDestructive';
import { getConnectivity } from '../../services/offline/connectivity';
import { deleteHarvestWithUndo } from '../../services/harvest/deleteHarvest';
import { MIN_HARVEST_KG, parseKg } from '../../utils/parseKg';
import { recordKg, varietyKg } from '../../utils/harvestSeasons';

/** The most one record can hold; a typo like 99999999 would skew the estimate for good. */
export const MAX_HARVEST_KG = 100000
/**
 * Past this many kg of fresh cherry per tree, a harvest is unusual enough to
 * ask "is that right?" (Figma "unusual amount"). A coffee tree gives roughly
 * 1-5 kg of cherry a season; 10 leaves room for big trees and a full season
 * logged at once. Also asked past twice the farm's largest record so far.
 */
const UNUSUAL_KG_PER_TREE = 10
const UNUSUAL_TIMES_LARGEST = 2

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

type HarvestFormRoute = RouteProp<RootStackParams, 'HarvestForm'>;
type HarvestFormNav = StackNavigationProp<RootStackParams, 'HarvestForm'>;

function nowClock(): string {
    const now = new Date()
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

function count(value: string | undefined): number {
    return Number(String(value ?? '').replace(/,/g, '')) || 0
}

/**
 * Log harvest and Edit harvest (Figma redesign row 3): step 1 asks for the
 * farm, when it was picked and the weight; step 2 shows it back to check
 * before saving. The date and time are filled in with now and can be
 * changed; future times and 0 kg are refused next to the field; an unusual
 * weight is asked about but can be kept; the same farm, day and kg twice is
 * asked about as a possible duplicate (user feedback, Nov 11).
 *
 * "Add a past harvest" asks for a month and year instead of a day and time:
 * seasons are counted by month, and nobody remembers the day of a harvest
 * from years ago.
 */
export default function HarvestFormScreen() {
    const navigation = useNavigation<HarvestFormNav>()
    const { harvestId, farmId: openedFromFarm, pastSeason } = useRoute<HarvestFormRoute>().params
    const { data, loading, error, saving, saveFailure, reload, change, save } = useHarvestRecord(harvestId)
    const { data: farms } = useFarms()
    const { data: allRecords } = useHarvests()

    const isNew = !harvestId
    // A past season: month and year only (existing records with no time
    // that are older than this year open the same way)
    const byMonth = Boolean(pastSeason)
    const [step, setStep] = useState<1 | 2>(1)
    const [wheelOpen, setWheelOpen] = useState(false)
    const [clockOpen, setClockOpen] = useState(false)
    const [discarding, setDiscarding] = useState(false)
    const [tried, setTried] = useState(false)
    // The weight a soft warning was accepted for; changing it asks again
    const [acceptedUnusual, setAcceptedUnusual] = useState<string | null>(null)
    const [duplicateOf, setDuplicateOf] = useState<{ id: string; time: string; message: string } | null>(null)
    const [acceptedDuplicate, setAcceptedDuplicate] = useState(false)
    const weightRef = useRef<ComponentRef<typeof TextInput>>(null)
    const robustaRef = useRef<ComponentRef<typeof TextInput>>(null)
    const goToTab = useGoToTab()
    // A tab tapped with a harvest half entered: ask first (Figma redesign, bottom nav on every screen)
    const [leavingFor, setLeavingFor] = useState<TabName | null>(null)
    // Still in the outbox: shown read-only, with the waiting change discardable
    const pending = data?.syncState
    const today = toIsoDate(new Date())

    // A new harvest starts on now (the phone's own date, time and time
    // zone); a past one is picked from the wheel straight away
    const blank = isNew && data !== null && !data.harvestDate
    useEffect(() => {
        if (!blank) return
        if (byMonth) {
            setWheelOpen(true)
        } else {
            change('harvestDate', today)
            change('harvestTime', nowClock())
        }
    }, [blank, byMonth, change, today])

    // Opened from a farm, that farm; otherwise, an owner with one farm has
    // nothing to choose, so it is filled in
    const prefillFarm = isNew && data !== null && !data.farmId
        ? (openedFromFarm ? (farms ?? []).find((farm) => farm.id === openedFromFarm)
            : (farms ?? []).length === 1 ? farms![0] : undefined)
        : undefined
    const [farmPrefilled, setFarmPrefilled] = useState(false)
    useEffect(() => {
        if (!prefillFarm) return
        change('farmId', prefillFarm.id)
        change('farmName', prefillFarm.name)
        setFarmPrefilled(true)
    }, [prefillFarm, change])

    const farm = (farms ?? []).find((entry) => entry.id === data?.farmId)
    const farmLabel = farm ? (farm.code ? `${farm.name} · ${farm.code}` : farm.name) : data?.farmName ?? ''

    // Per variety (Figma redesign, Nov 12): two kg fields; the total is their sum
    const arabicaKg = parseKg(data?.arabicaKg)
    const robustaKg = parseKg(data?.robustaKg)
    const arabicaText = (data?.arabicaKg ?? '').trim()
    const robustaText = (data?.robustaKg ?? '').trim()
    // An older record logged before varieties were asked keeps its total until split
    const legacyTotal = !isNew && !arabicaText && !robustaText ? parseKg(data?.quantity) : null
    const quantityKg = legacyTotal ?? (arabicaText || robustaText ? Math.round(((arabicaKg ?? 0) + (robustaKg ?? 0)) * 100) / 100 : null)
    const badNumber = (arabicaText && arabicaKg === null) || (robustaText && robustaKg === null)
    const inFuture = Boolean(data?.harvestDate) && (
        data!.harvestDate > today
        || (data!.harvestDate === today && Boolean(data!.harvestTime) && data!.harvestTime! > nowClock())
    )
    const problems = {
        farmId: data && !data.farmId ? 'Choose the farm this harvest came from.' : undefined,
        harvestDate: data && !data.harvestDate
            ? (byMonth ? 'Pick the month and year it was picked.' : 'Pick when it was picked.')
            : inFuture ? 'Date and time must be now or earlier.' : undefined,
        quantity: !data ? undefined
            : badNumber ? 'Enter the kg as a number, like 12.5.'
                : quantityKg === null || quantityKg < MIN_HARVEST_KG ? 'Enter the kg picked for at least one variety.'
                    : quantityKg > MAX_HARVEST_KG ? `That is more than one record can hold. Enter ${MAX_HARVEST_KG.toLocaleString()} kg or less in all.`
                        : undefined,
    }
    const shown: Partial<typeof problems> = tried ? problems : {}
    const blocking = Object.values(problems).filter(Boolean)

    // Soft check: far more than this farm usually gives
    const otherRecords = useMemo(
        () => (allRecords ?? []).filter((record) => record.farmId === data?.farmId && record.id !== harvestId),
        [allRecords, data?.farmId, harvestId],
    )
    // Unusual: far more than this variety's trees or past harvests usually give
    const varietyTrees = { arabica: count(farm?.arabicaCount), robusta: count(farm?.robustaCount) }
    const totalTrees = varietyTrees.arabica + varietyTrees.robusta
    const arabicaShare = totalTrees ? varietyTrees.arabica / totalTrees : 0.5
    const unusualVarieties = new Set<'arabica' | 'robusta'>()
    const unusualCheck = (['arabica', 'robusta'] as const).map((variety) => {
        const kg = variety === 'arabica' ? arabicaKg : robustaKg
        if (kg === null || kg < MIN_HARVEST_KG) return null
        const trees = varietyTrees[variety]
        const largest = Math.max(0, ...otherRecords.map((record) => varietyKg(record, variety, arabicaShare)))
        const tooMuch = (trees > 0 && kg / trees > UNUSUAL_KG_PER_TREE) || (largest > 0 && kg > largest * UNUSUAL_TIMES_LARGEST)
        if (!tooMuch) return null
        unusualVarieties.add(variety)
        const name = variety === 'arabica' ? 'Arabica' : 'Robusta'
        return [
            trees > 0 ? `${kg.toLocaleString()} kg of ${name} is about ${Math.round(kg / trees).toLocaleString()} kg per tree for ${trees.toLocaleString()} ${trees === 1 ? 'tree' : 'trees'}` : `${kg.toLocaleString()} kg of ${name}`,
            largest > 0 ? `, much more than past harvests (max ${Math.round(largest).toLocaleString()} kg)` : ', much more than a farm this size usually gives',
            '. Check the number. If it is right, tap "It\'s correct, next".',
        ].join('')
    }).filter(Boolean)
    const unusual = unusualCheck.length > 0
    const unusualMessage = unusual ? unusualCheck.join(' ') : null
    const enteredKey = `${data?.arabicaKg ?? ''}|${data?.robustaKg ?? ''}`
    const warningShown = tried && unusual && acceptedUnusual !== enteredKey

    function goToCheck(unusualAccepted = false) {
        setTried(true)
        if (blocking.length > 0) return
        if (unusual && !unusualAccepted && acceptedUnusual !== enteredKey) return
        // Same farm, same day, same kg: probably logged twice
        if (!acceptedDuplicate && data && quantityKg !== null) {
            const twin = otherRecords.find((record) =>
                record.harvestDate.slice(0, 10) === data.harvestDate
                && Math.abs(recordKg(record) - quantityKg) < 0.005
                && Math.abs(varietyKg(record, 'arabica', arabicaShare) - (arabicaKg ?? 0)) < 0.005)
            if (twin) {
                const time = formatClock(twin.harvestTime)
                // Worded now, so the dialog never reads from a form that changed underneath it
                setDuplicateOf({
                    id: twin.id,
                    time,
                    message: `${farm?.name ?? data.farmName ?? 'This farm'} already has ${splitLabel(arabicaKg, robustaKg, quantityKg)} on ${data.harvestDate === today ? 'today' : formatLongDate(data.harvestDate)}${time ? ` at ${time}` : ''}. Is this a different harvest?`,
                })
                return
            }
        }
        setStep(2)
    }

    async function handleSave() {
        if (!(await save())) return
        const state = navigation.getState()
        const cameFrom = state.routes[state.index - 1]?.name
        if (isNew && cameFrom === 'HarvestRecords') {
            navigation.popTo('HarvestRecords', {
                justSaved: {
                    kg: legacyTotal !== null ? `${quantityKg ?? 0} kg` : splitLabel(arabicaKg, robustaKg, quantityKg).replace(' + ', ', '),
                    offline: getConnectivity() === 'offline',
                },
            })
            return
        }
        navigation.goBack()
    }

    async function handleDiscard() {
        const confirmed = await confirmDestructive({
            title: 'Discard the waiting change?',
            message: isNew || harvestId.startsWith('local-')
                ? "This record hasn't been uploaded, so discarding it loses it for good."
                : "Your edit hasn't been uploaded, so the record goes back to how it was last saved.",
            confirmLabel: 'Discard',
            cancelLabel: 'Keep it',
        })
        if (!confirmed) return
        setDiscarding(true)
        const entry = await pendingChangeFor('harvest', harvestId)
        if (entry) await discardChange(entry)
        navigation.goBack()
    }

    function changeVariety(field: 'arabicaKg' | 'robustaKg', text: string) {
        // Digits and one decimal mark only, at most 2 decimals, as the field says
        const cleaned = text.replace(/[^0-9.,]/g, '').replace(/([.,].*)[.,]/g, '$1').replace(/([.,]\d{2})\d+$/, '$1')
        change(field, cleaned)
        const other = field === 'arabicaKg' ? data?.robustaKg : data?.arabicaKg
        const total = (parseKg(cleaned) ?? 0) + (parseKg(other) ?? 0)
        change('quantity', String(Math.round(total * 100) / 100))
        setAcceptedDuplicate(false)
    }

    function handleDelete() {
        if (!data) return
        // No "are you sure": the list it returns to offers Undo for a few seconds
        deleteHarvestWithUndo(data)
        navigation.goBack()
    }

    function pickWheel(value: WheelValue) {
        setWheelOpen(false)
        const pad = (n: number) => String(n).padStart(2, '0')
        if (byMonth) {
            // A month is stored as its 15th (today, if that is later): seasons
            // are counted in 90-day steps, so the day doesn't move a season
            const mid = `${value.year}-${pad(value.month + 1)}-15`
            change('harvestDate', mid > today ? today : mid)
            change('harvestTime', '')
            return
        }
        change('harvestDate', `${value.year}-${pad(value.month + 1)}-${pad(value.day)}`)
        // Then the time, which is what tells two harvests on one day apart
        setClockOpen(true)
    }

    const wheelValue: WheelValue | null = data?.harvestDate
        ? { year: Number(data.harvestDate.slice(0, 4)), month: Number(data.harvestDate.slice(5, 7)) - 1, day: Number(data.harvestDate.slice(8, 10)) }
        : null
    const whenLabel = !data?.harvestDate ? (byMonth ? 'Pick month and year' : 'Pick date and time')
        : byMonth ? `${MONTHS[Number(data.harvestDate.slice(5, 7)) - 1]} ${data.harvestDate.slice(0, 4)}`
            : `${formatDateTime(data.harvestDate, data.harvestTime)}${data.harvestDate === today && data.harvestTime === nowClock() ? ' (now)' : ''}`

    const title = isNew ? (byMonth ? 'Add a past harvest' : 'Log harvest') : 'Edit harvest'

    const actions = step === 1 ? (
        warningShown ? (
            <View style={styles.stack}>
                <ActionButton label="It's correct, next" icon="arrow-right" tone="brand" shape="pill" height={56}
                    onPress={() => { setAcceptedUnusual(enteredKey); goToCheck(true) }} />
                <ActionButton label="Fix the number" tone="brandOutline" shape="pill" height={56}
                    onPress={() => (unusualVarieties.has('arabica') ? weightRef : robustaRef).current?.focus()} />
            </View>
        ) : (
            <ActionButton label="Next: check and save" icon="arrow-right" tone="brand" shape="pill" height={56}
                onPress={() => goToCheck()} disabled={Boolean(pending)} />
        )
    ) : (
        <View style={styles.row}>
            <View style={styles.back}>
                <ActionButton label="Back" icon="arrow-left" tone="brandOutline" shape="pill" height={56} onPress={() => setStep(1)} />
            </View>
            <View style={styles.grow}>
                <ActionButton label={isNew ? 'Save harvest' : 'Save changes'} icon="check" tone="brand" shape="pill" height={56}
                    onPress={handleSave} loading={saving} />
            </View>
        </View>
    )

    const entered = isNew ? Boolean(arabicaText || robustaText) : true
    function onTabPress(tab: TabName) {
        if (entered && !pending) setLeavingFor(tab)
        else goToTab(tab)
    }

    return (
        <View style={styles.grow}>
        <FormScreen
            title={title}
            onBack={() => (step === 2 ? setStep(1) : navigation.goBack())}
            loading={loading}
            error={error}
            onRetry={reload}
            hasData={Boolean(data)}
            saveError={saveFailure ?? (tried && blocking.length > 1 ? `${blocking.length} things to fix before saving.` : null)}
            // Clear of the Scan button rising out of the tab bar below
            actions={<View style={styles.actionsWrap}>{actions}</View>}
            headerAction={!isNew && !pending && step === 1 ? <DeleteBarAction label="Delete harvest" onPress={handleDelete} disabled={saving} /> : undefined}
        >
            <StepProgress step={step} total={2} label={step === 1 ? 'Harvest details' : 'Check and save'} />

            {pending && (
                <PendingNotice state={pending} noun="record" onDiscard={handleDiscard} discarding={discarding} />
            )}

            {step === 1 ? (
                <>
                    <FormField label="Farm" required error={shown.farmId} helper={farmPrefilled ? 'Filled in from the farm you opened.' : undefined}>
                        <AppDropdown
                            data={(farms ?? []).map((entry) => ({
                                label: entry.code ? `${entry.name} · ${entry.code}` : entry.name,
                                value: entry.id,
                            }))}
                            labelField="label"
                            valueField="value"
                            value={data?.farmId ?? ''}
                            placeholder="Choose farm"
                            style={shown.farmId ? farmFormStyles.fieldInvalid : undefined}
                            onChange={(choice) => {
                                const picked = (farms ?? []).find((f) => f.id === choice.value)
                                change('farmId', String(choice.value))
                                change('farmName', picked?.name ?? '')
                                setFarmPrefilled(false)
                                setAcceptedDuplicate(false)
                            }}
                        />
                    </FormField>

                    <FormField
                        label={byMonth ? 'Month and year picked' : 'Date and time picked'}
                        required
                        error={shown.harvestDate}
                        helper={byMonth ? 'The day is not needed: seasons are counted by month.' : isNew ? 'Filled in for you. Tap to change it.' : undefined}
                    >
                        <Pressable
                            onPress={() => setWheelOpen(true)}
                            style={[farmFormStyles.pickerField, shown.harvestDate && farmFormStyles.fieldInvalid]}
                            accessibilityRole="button"
                            accessibilityLabel={`${byMonth ? 'Month and year' : 'Date and time'} picked, ${whenLabel}`}
                        >
                            <Text style={data?.harvestDate ? farmFormStyles.locationValue : farmFormStyles.locationPlaceholder}>{whenLabel}</Text>
                            <MaterialDesignIcons name="calendar-blank-outline" size={24} color={COLORS.rdText} />
                        </Pressable>
                        {clockOpen && (
                            <DateTimePicker
                                value={(() => {
                                    const [h, m] = (data?.harvestTime || nowClock()).split(':').map(Number)
                                    const value = new Date()
                                    value.setHours(h, m, 0, 0)
                                    return value
                                })()}
                                mode="time"
                                display="default"
                                onValueChange={(_event, picked) => {
                                    setClockOpen(false)
                                    change('harvestTime', `${String(picked.getHours()).padStart(2, '0')}:${String(picked.getMinutes()).padStart(2, '0')}`)
                                    setAcceptedDuplicate(false)
                                }}
                                onDismiss={() => setClockOpen(false)}
                            />
                        )}
                    </FormField>

                    {([
                        { field: 'arabicaKg' as const, name: 'Arabica', color: COLORS.rdArabica, ref: weightRef },
                        { field: 'robustaKg' as const, name: 'Robusta', color: COLORS.rdRobusta, ref: robustaRef },
                    ]).map((entry, index) => (
                        <View key={entry.field} style={styles.varietyField}>
                            <View style={styles.varietyLabelRow}>
                                <View style={[styles.varietyDot, { backgroundColor: entry.color }]} />
                                <Text style={styles.varietyLabel}>{`${entry.name} picked (kg of fresh cherry)`}</Text>
                            </View>
                            <View style={[
                                styles.weightBox,
                                shown.quantity ? farmFormStyles.fieldInvalid
                                    : warningShown && unusualVarieties.has(entry.field === 'arabicaKg' ? 'arabica' : 'robusta') ? styles.weightWarning : null,
                            ]}>
                                <TextInput
                                    ref={entry.ref}
                                    value={data?.[entry.field] ?? ''}
                                    onChangeText={(text) => changeVariety(entry.field, text)}
                                    placeholder="0"
                                    placeholderTextColor={COLORS.rdTextSecondary}
                                    keyboardType="decimal-pad"
                                    maxLength={9}
                                    style={styles.weightInput}
                                    accessibilityLabel={`${entry.name} picked in kilograms`}
                                    returnKeyType={index === 0 ? 'next' : 'done'}
                                    onSubmitEditing={index === 0 ? () => robustaRef.current?.focus() : undefined}
                                />
                                <View style={styles.unitRule} />
                                <Text style={styles.unit}>kg</Text>
                            </View>
                        </View>
                    ))}
                    {shown.quantity && (
                        <View style={styles.warningRow}>
                            <MaterialDesignIcons name="alert-circle-outline" size={18} color={COLORS.dangerInk} />
                            <Text style={styles.errorText}>{shown.quantity}</Text>
                        </View>
                    )}
                    {warningShown && unusualMessage && (
                        <View style={styles.warningRow}>
                            <MaterialDesignIcons name="alert-outline" size={18} color={COLORS.rdWarningInk} />
                            <Text style={styles.warningText}>{unusualMessage}</Text>
                        </View>
                    )}
                    <Text style={styles.totalLine}>
                        <Text style={styles.totalStrong}>{`Total ${(quantityKg ?? 0).toLocaleString()} kg`}</Text>
                        {legacyTotal !== null ? '  ·  Logged before varieties were asked. Fill in both to split it.' : '  ·  Only fill in the varieties you picked.'}
                    </Text>
                </>
            ) : (
                <>
                    <Text style={styles.checkTitle}>Check the harvest before saving</Text>
                    <View style={styles.checkCard}>
                        <CheckRow icon="scale" label={legacyTotal !== null ? 'Weight' : splitLabel(arabicaKg, robustaKg, null)} value={`${quantityKg?.toLocaleString() ?? ''} kg total`} big onChange={() => { setStep(1); setTimeout(() => weightRef.current?.focus(), 200) }} />
                        <CheckRow icon="tractor-variant" label="Farm" value={farmLabel} onChange={() => setStep(1)} />
                        <CheckRow
                            icon="calendar-blank-outline"
                            label={byMonth ? 'Month and year picked' : 'Date and time picked'}
                            value={whenLabel.replace(' (now)', '')}
                            onChange={() => { setStep(1); setWheelOpen(true) }}
                        />
                    </View>
                    <View style={styles.noteRow}>
                        <MaterialDesignIcons name="pencil-outline" size={16} color={COLORS.rdTextSecondary} />
                        <Text style={styles.note}>You can edit or delete this record later in Harvest records.</Text>
                    </View>
                </>
            )}

            <DateWheelPicker
                visible={wheelOpen}
                title="When was it harvested?"
                mode={byMonth ? 'month' : 'day'}
                value={wheelValue}
                onCancel={() => setWheelOpen(false)}
                onConfirm={pickWheel}
            />

            <Modal visible={duplicateOf !== null} transparent animationType="fade" onRequestClose={() => setDuplicateOf(null)}>
                <View style={styles.scrim}>
                    <View style={styles.dialog}>
                        <MaterialDesignIcons name="content-copy" size={24} color={COLORS.rdRobusta} />
                        <Text style={styles.dialogTitle}>Already saved?</Text>
                        <Text style={styles.dialogMessage}>
                            {duplicateOf?.message ?? ''}
                        </Text>
                        <ActionButton label="Yes, save as new harvest" tone="brand" shape="pill" height={48}
                            onPress={() => { setDuplicateOf(null); setAcceptedDuplicate(true); setStep(2) }} />
                        <ActionButton label={`Open the ${duplicateOf?.time || 'saved'} harvest`} tone="brandOutline" shape="pill" height={48}
                            onPress={() => { const id = duplicateOf!.id; setDuplicateOf(null); navigation.replace('HarvestForm', { harvestId: id }) }} />
                        <Pressable onPress={() => setDuplicateOf(null)} accessibilityRole="button" style={styles.cancel}>
                            <Text style={styles.cancelLabel}>Cancel</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </FormScreen>
        <StackTabBar active="Harvest" onTabPress={onTabPress} />
        <ChoiceDialog
            visible={leavingFor !== null}
            icon="help-circle-outline"
            title={isNew ? 'Leave this harvest?' : 'Leave without saving?'}
            message={isNew ? "It isn't saved yet. If you leave now, what you typed is lost." : 'Your changes to this record are not saved yet.'}
            onDismiss={() => setLeavingFor(null)}
            choices={[
                { label: isNew ? 'Keep logging' : 'Keep editing', onPress: () => setLeavingFor(null) },
                { label: 'Discard and leave', kind: 'danger', onPress: () => { const tab = leavingFor!; setLeavingFor(null); goToTab(tab) } },
            ]}
        />
        </View>
    )
}

/** "Arabica 60 kg + Robusta 120 kg", or the total alone */
function splitLabel(arabica: number | null, robusta: number | null, total: number | null): string {
    const parts = [
        arabica ? `Arabica ${arabica.toLocaleString()} kg` : null,
        robusta ? `Robusta ${robusta.toLocaleString()} kg` : null,
    ].filter(Boolean)
    return parts.length ? parts.join(' + ') : `${(total ?? 0).toLocaleString()} kg`
}

function CheckRow({ icon, label, value, onChange, big = false }: { icon: string; label: string; value: string; onChange: () => void; big?: boolean }) {
    return (
        <View style={styles.checkRow}>
            <MaterialDesignIcons name={icon as never} size={22} color={COLORS.rdTextSecondary} />
            <View style={styles.grow}>
                <Text style={styles.checkLabel}>{label}</Text>
                <Text style={big ? styles.checkBig : styles.checkValue}>{value}</Text>
            </View>
            <Pressable onPress={onChange} accessibilityRole="button" accessibilityLabel={`Change ${label.toLowerCase()}`} hitSlop={12} style={styles.change}>
                <Text style={styles.changeLabel}>Change</Text>
            </Pressable>
        </View>
    )
}

const styles = StyleSheet.create({
    actionsWrap: { alignSelf: 'stretch', paddingBottom: TAB_SCAN_RISE },
    stack: { gap: 8, alignSelf: 'stretch' },
    row: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
    back: { flexBasis: 120 },
    grow: { flex: 1 },
    weightBox: {
        minHeight: 64,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdCard,
    },
    weightWarning: {
        borderWidth: 2,
        borderColor: COLORS.rdWarningBorder,
    },
    weightInput: {
        flex: 1,
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 28,
        color: COLORS.rdText,
        paddingVertical: 8,
    },
    unitRule: {
        width: 1,
        height: 28,
        marginHorizontal: 12,
        backgroundColor: COLORS.rdBorderSubtle,
    },
    unit: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdTextSecondary,
    },
    warningRow: { flexDirection: 'row', gap: 6, paddingTop: 6 },
    errorText: { ...TEXT_STYLES.body, flex: 1, color: COLORS.dangerInk },
    varietyField: { gap: 6 },
    varietyLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    varietyDot: { width: 10, height: 10, borderRadius: 5 },
    varietyLabel: { ...TEXT_STYLES.labelMedium, color: COLORS.rdText },
    totalLine: { ...TEXT_STYLES.body, color: COLORS.rdTextSecondary },
    totalStrong: { ...TEXT_STYLES.labelMedium, color: COLORS.rdText },
    warningText: { ...TEXT_STYLES.body, flex: 1, color: COLORS.rdWarningInk },
    checkTitle: { ...TEXT_STYLES.titleSmall, color: COLORS.rdText },
    checkCard: {
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
        paddingHorizontal: 16,
    },
    checkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.rdBorderSubtle,
    },
    checkLabel: { ...TEXT_STYLES.body, color: COLORS.rdTextSecondary },
    checkValue: { ...TEXT_STYLES.titleSmall, color: COLORS.rdText },
    checkBig: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 28,
        lineHeight: 36,
        color: COLORS.rdHarvest,
    },
    change: { minHeight: 44, justifyContent: 'center' },
    changeLabel: { ...TEXT_STYLES.labelMedium, color: COLORS.rdPrimary },
    noteRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    note: { ...TEXT_STYLES.body, flex: 1, color: COLORS.rdTextSecondary },
    scrim: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(23, 35, 28, 0.5)' },
    dialog: { gap: 12, padding: 20, borderRadius: 24, backgroundColor: COLORS.rdCard },
    dialogTitle: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 22,
        lineHeight: 30,
        color: COLORS.rdText,
    },
    dialogMessage: { ...TEXT_STYLES.body, color: COLORS.rdTextSecondary },
    cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    cancelLabel: { ...TEXT_STYLES.labelLarge, color: COLORS.rdPrimary },
})
