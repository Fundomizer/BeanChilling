import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS } from '../../styles/theme';
import { farmFormStyles } from '../../styles/farm/farmFormStyle';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import FormScreen from '../../components/common/FormScreen';
import DeleteBarAction from '../../components/common/DeleteBarAction';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import PendingNotice from '../../components/common/PendingNotice';
import AppTextInput from '../../components/wrappers/AppTextInput';
import AppDropdown from '../../components/wrappers/AppDropdown';
import { useHarvestRecord } from '../../hooks/useHarvestRecord';
import { useFarms } from '../../hooks/useFarms';
import { RootStackParams } from '../../types/navigationTypes';
import { formatLongDate } from '../../utils/formatHarvestDate';
import { fromIsoDate, toIsoDate } from '../../utils/isoDate';
import { discardChange, pendingChangeFor } from '../../services/offline/sync';
import { confirmDestructive } from '../../utils/confirmDestructive';
import { getConnectivity } from '../../services/offline/connectivity';
import { deleteHarvestWithUndo } from '../../services/harvest/deleteHarvest';
import { EARLIEST_PICKER_DATE } from '../../utils/datePickerLimits';
import { MIN_HARVEST_KG, parseKg } from '../../utils/parseKg';

/** The most one record can hold; a typo like 99999999 would skew the estimate for good. */
export const MAX_HARVEST_KG = 100000

type HarvestFormRoute = RouteProp<RootStackParams, 'HarvestForm'>;
type HarvestFormNav = StackNavigationProp<RootStackParams, 'HarvestForm'>;

/**
 * Add Record and Edit Record share every field, so one screen covers both. A
 * blank harvestId means the user is adding.
 *
 * Only farm, date and kg are asked for (Figma "Log harvest"): they are all the
 * harvest estimate uses. Unit, grade, method and notes an older record already
 * has are kept as they are when it is saved again.
 */
export default function HarvestFormScreen() {
    const navigation = useNavigation<HarvestFormNav>()
    const { harvestId, farmId: openedFromFarm, pastSeason } = useRoute<HarvestFormRoute>().params
    const { data, loading, error, saving, saveFailure, reload, change, save } =
        useHarvestRecord(harvestId)
    const { data: farms } = useFarms()
    // "Add a past harvest": the date is the one thing to change, so ask it first
    const [showDatePicker, setShowDatePicker] = useState(Boolean(pastSeason))

    const isNew = !harvestId
    const [discarding, setDiscarding] = useState(false)
    // Still in the outbox: shown read-only, with the waiting change discardable
    const pending = data?.syncState
    const today = toIsoDate(new Date())

    // A new harvest starts on today's date (the phone's own date and time
    // zone) and, when logged from a farm's page, on that farm. Both stay
    // editable; a planting date, by contrast, is never guessed.
    const blankDate = isNew && data !== null && !data.harvestDate
    useEffect(() => {
        if (blankDate) change('harvestDate', today)
    }, [blankDate, change, today])
    // Opened from a farm, that farm; otherwise, an owner with one farm has
    // nothing to choose, so it is filled in
    const prefillFarm = isNew && data !== null && !data.farmId
        ? (openedFromFarm ? (farms ?? []).find((farm) => farm.id === openedFromFarm)
            : (farms ?? []).length === 1 ? farms![0] : undefined)
        : undefined
    useEffect(() => {
        if (!prefillFarm) return
        change('farmId', prefillFarm.id)
        change('farmName', prefillFarm.name)
    }, [prefillFarm, change])

    // What stops a save, said next to the field and again beside the button
    const quantityKg = parseKg(data?.quantity)
    const tooMuch = quantityKg !== null && quantityKg > MAX_HARVEST_KG
    const problems = {
        farmId: data && !data.farmId ? 'Choose the farm this harvest came from.' : undefined,
        harvestDate: data && !data.harvestDate ? 'Pick the day it was picked.' : undefined,
        quantity: data && (quantityKg === null || quantityKg < MIN_HARVEST_KG)
            ? `Enter the kg of fresh cherry picked as a number, at least ${MIN_HARVEST_KG}.`
            : tooMuch ? `That is more than one harvest record can hold. Enter ${MAX_HARVEST_KG.toLocaleString()} kg or less.` : undefined,
    }
    const [tried, setTried] = useState(false)
    const shown: Partial<typeof problems> = tried ? problems : {}
    const summary = Object.values(problems).filter(Boolean)

    async function handleSave() {
        setTried(true)
        if (summary.length > 0) return
        if (!(await save())) return
        // Logged from Harvest records: back there, which says it was saved
        // (Figma "HarvestRecords · just saved")
        const state = navigation.getState()
        const cameFrom = state.routes[state.index - 1]?.name
        if (isNew && cameFrom === 'HarvestRecords') {
            navigation.popTo('HarvestRecords', {
                justSaved: {
                    // "12,5" as typed reads back as 12.5, the way it was saved
                    kg: String(Number((data?.quantity ?? '').replace(',', '.')) || 0),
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

    async function handleDelete() {
        if (!data) return
        const confirmed = await confirmDestructive({
            title: `Delete the ${formatLongDate(data.harvestDate)} harvest?`,
            message: `${data.quantity} kg from ${data.farmName} is removed from your records and the harvest estimate. You can undo it for a few seconds.`,
            confirmLabel: 'Delete harvest',
        })
        if (!confirmed) return

        deleteHarvestWithUndo(data)
        navigation.goBack()
    }

    return (
        <FormScreen
            title={isNew ? 'Log harvest' : 'Edit harvest'}
            onBack={() => navigation.goBack()}
            loading={loading}
            error={error}
            onRetry={reload}
            hasData={Boolean(data)}
            // Points at the red fields rather than repeating their message (QA C-list: "the same error twice")
            saveError={saveFailure ?? (tried && summary.length > 0 ? (summary.length === 1 ? 'Fix the field marked in red to save.' : `Fix the ${summary.length} fields marked in red to save.`) : null)}
            actions={
                <ActionButton
                    label={isNew ? 'Save harvest' : 'Save changes'}
                    icon={isNew ? 'plus' : 'check'}
                    tone="brand"
                    shape="pill"
                    height={56}
                    onPress={handleSave}
                    loading={saving}
                    disabled={Boolean(pending)}
                />
            }
            // A typo like 3200 kg for 320 would skew the estimate for good
            headerAction={!isNew && !pending ? <DeleteBarAction label="Delete harvest" onPress={handleDelete} disabled={saving} /> : undefined}
        >
            {pending && (
                <PendingNotice state={pending} noun="record" onDiscard={handleDiscard} discarding={discarding} />
            )}

            <FormField
                label="Farm"
                required
                error={shown.farmId}
            >
                <AppDropdown
                    data={(farms ?? []).map((farm) => ({
                        label: farm.code ? `${farm.name} · ${farm.code}` : farm.name,
                        value: farm.id,
                    }))}
                    labelField="label"
                    valueField="value"
                    value={data?.farmId ?? ''}
                    placeholder="Choose farm"
                    style={shown.farmId ? farmFormStyles.fieldInvalid : undefined}
                    onChange={(choice) => {
                        const farm = (farms ?? []).find((f) => f.id === choice.value)
                        change('farmId', String(choice.value))
                        // Kept alongside the id so the list needs no second call
                        change('farmName', farm?.name ?? '')
                    }}
                />
            </FormField>

            <FormField
                label="Harvest date"
                required
                error={shown.harvestDate}
            >
                {/* One field, the calendar inside it (Figma "Log harvest"): tapping anywhere picks the date */}
                <Pressable
                    onPress={() => setShowDatePicker(true)}
                    style={[farmFormStyles.pickerField, shown.harvestDate && farmFormStyles.fieldInvalid]}
                    accessibilityRole="button"
                    accessibilityLabel="Pick harvest date"
                >
                    <Text style={data?.harvestDate ? farmFormStyles.locationValue : farmFormStyles.locationPlaceholder}>
                        {data?.harvestDate
                            ? `${formatLongDate(data.harvestDate)}${data.harvestDate === today ? ' (today)' : ''}`
                            : 'Pick a date'}
                    </Text>
                    <MaterialDesignIcons name="calendar-blank-outline" size={24} color={COLORS.rdText} />
                </Pressable>

                {showDatePicker && (
                    <DateTimePicker
                        value={data?.harvestDate ? fromIsoDate(data.harvestDate) : new Date()}
                        mode="date"
                        display="default"
                        minimumDate={EARLIEST_PICKER_DATE}
                        maximumDate={new Date()}
                        onValueChange={(_event, selectedDate) => {
                            setShowDatePicker(false)
                            change('harvestDate', toIsoDate(selectedDate))
                        }}
                        onDismiss={() => setShowDatePicker(false)}
                    />
                )}
            </FormField>

            <FormField
                label="Quantity harvested (kg of fresh cherry)"
                required
                error={shown.quantity}
            >
                <AppTextInput
                    value={data?.quantity ?? ''}
                    onChangeText={(text) => change('quantity', text)}
                    placeholder="For example 12.5"
                    keyboardType="decimal-pad"
                    mode="flat"
                    accessibilityLabel="Quantity harvested in kg"
                    style={shown.quantity ? farmFormStyles.fieldInvalid : undefined}
                />
            </FormField>
        </FormScreen>
    )
}
