import { useState } from 'react';
import { View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import FormScreen from '../../components/common/FormScreen';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import IconButton from '../../components/common/IconButton';
import PendingNotice from '../../components/common/PendingNotice';
import AppTextInput from '../../components/wrappers/AppTextInput';
import AppDropdown from '../../components/wrappers/AppDropdown';
import { useHarvestRecord } from '../../hooks/useHarvestRecord';
import { useFarms } from '../../hooks/useFarms';
import { RootStackParams } from '../../types/navigationTypes';
import { formControlStyles } from '../../styles/common/formControlStyle';
import { formatHarvestDate } from '../../utils/formatHarvestDate';
import { fromIsoDate, toIsoDate } from '../../utils/isoDate';
import { discardChange, pendingChangeFor } from '../../services/offline/sync';
import { confirmDestructive } from '../../utils/confirmDestructive';

type HarvestFormRoute = RouteProp<RootStackParams, 'HarvestForm'>;
type HarvestFormNav = StackNavigationProp<RootStackParams, 'HarvestForm'>;

/** react-native-element-dropdown wants objects, so plain lists are wrapped. */
function toChoices(values: string[] = []) {
    return values.map((value) => ({ label: value, value }))
}

/**
 * Add Record and Edit Record share every field, so one screen covers both. A
 * blank harvestId means the user is adding.
 */
export default function HarvestFormScreen() {
    const navigation = useNavigation<HarvestFormNav>()
    const { harvestId } = useRoute<HarvestFormRoute>().params
    const { data, options, loading, error, saving, saveFailure, reload, change, save } =
        useHarvestRecord(harvestId)
    const { data: farms } = useFarms()
    const [showDatePicker, setShowDatePicker] = useState(false)

    const isNew = !harvestId
    const [discarding, setDiscarding] = useState(false)
    // Still in the outbox: shown read-only, with the waiting change discardable
    const pending = data?.syncState

    async function handleSave() {
        if (await save()) navigation.goBack()
    }

    async function handleDiscard() {
        const confirmed = await confirmDestructive({
            title: 'Discard the waiting change?',
            message: isNew || harvestId.startsWith('local-')
                ? "This record hasn't been uploaded, so discarding it loses it for good."
                : "Your edit hasn't been uploaded, so the record goes back to how it was last saved.",
            confirmLabel: 'Discard',
        })
        if (!confirmed) return

        setDiscarding(true)
        const entry = await pendingChangeFor('harvest', harvestId)
        if (entry) await discardChange(entry)
        navigation.goBack()
    }

    return (
        <FormScreen
            title="Harvesting"
            onBack={() => navigation.goBack()}
            loading={loading}
            error={error}
            onRetry={reload}
            hasData={Boolean(data)}
            saveError={saveFailure}
            actions={
                <ActionButton
                    label={isNew ? 'Add Record' : 'Save changes'}
                    icon={isNew ? undefined : 'check'}
                    onPress={handleSave}
                    loading={saving}
                    disabled={Boolean(pending)}
                />
            }
        >
            {pending && (
                <PendingNotice state={pending} noun="record" onDiscard={handleDiscard} discarding={discarding} />
            )}

            <FormField label="Farm">
                <AppDropdown
                    data={(farms ?? []).map((farm) => ({ label: farm.name, value: farm.id }))}
                    labelField="label"
                    valueField="value"
                    value={data?.farmId ?? ''}
                    placeholder="Choose farm"
                    onChange={(choice) => {
                        const farm = (farms ?? []).find((f) => f.id === choice.value)
                        change('farmId', String(choice.value))
                        // Kept alongside the id so the list needs no second call
                        change('farmName', farm?.name ?? '')
                    }}
                />
            </FormField>

            <FormField label="Harvest Date">
                <View style={formControlStyles.withTrailing}>
                    <AppTextInput
                        value={data?.harvestDate ? formatHarvestDate(data.harvestDate) : ''}
                        placeholder="MM/DD/YYYY"
                        mode="flat"
                        editable={false}
                        style={formControlStyles.grow}
                    />
                    <IconButton
                        name="calendar"
                        label="Pick harvest date"
                        onPress={() => setShowDatePicker(true)}
                        size={20}
                    />
                </View>

                {showDatePicker && (
                    <DateTimePicker
                        value={data?.harvestDate ? fromIsoDate(data.harvestDate) : new Date()}
                        mode="date"
                        display="default"
                        maximumDate={new Date()}
                        onValueChange={(_event, selectedDate) => {
                            setShowDatePicker(false)
                            change('harvestDate', toIsoDate(selectedDate))
                        }}
                        onDismiss={() => setShowDatePicker(false)}
                    />
                )}
            </FormField>

            <FormField label="Quantity Harvested">
                <View style={formControlStyles.split}>
                    <AppTextInput
                        value={data?.quantity ?? ''}
                        onChangeText={(text) => change('quantity', text)}
                        placeholder="Enter value"
                        keyboardType="numeric"
                        mode="flat"
                        style={formControlStyles.splitMain}
                    />
                    <AppDropdown
                        data={toChoices(options?.units)}
                        labelField="label"
                        valueField="value"
                        value={data?.unit ?? ''}
                        placeholder="Unit"
                        onChange={(choice) => change('unit', String(choice.value))}
                        style={formControlStyles.splitUnit}
                    />
                </View>
            </FormField>

            <FormField label="Quality Grade">
                <AppDropdown
                    data={toChoices(options?.qualityGrades)}
                    labelField="label"
                    valueField="value"
                    value={data?.qualityGrade ?? ''}
                    placeholder="Choose grade"
                    onChange={(choice) => change('qualityGrade', String(choice.value))}
                />
            </FormField>

            <FormField label="Harvest Method">
                <AppDropdown
                    data={toChoices(options?.harvestMethods)}
                    labelField="label"
                    valueField="value"
                    value={data?.harvestMethod ?? ''}
                    placeholder="Choose method"
                    onChange={(choice) => change('harvestMethod', String(choice.value))}
                />
            </FormField>

            <FormField label="Selling Price (optional)">
                <AppTextInput
                    value={data?.sellingPrice ?? ''}
                    onChangeText={(text) => change('sellingPrice', text)}
                    placeholder="Enter value"
                    keyboardType="numeric"
                    mode="flat"
                />
            </FormField>

            <FormField label="Notes">
                <AppTextInput
                    value={data?.notes ?? ''}
                    onChangeText={(text) => change('notes', text)}
                    placeholder="Add additional notes..."
                    mode="flat"
                    multiline
                    numberOfLines={5}
                    style={formControlStyles.textArea}
                />
            </FormField>
        </FormScreen>
    )
}
