import DateTimePicker from '@react-native-community/datetimepicker';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useCallback, useState } from 'react';
import { Pressable, Text } from 'react-native';
import ActionButton from '../../components/common/ActionButton';
import FormField from '../../components/common/FormField';
import FormScreen from '../../components/common/FormScreen';
import OptionPills, { PillOption } from '../../components/common/OptionPills';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { useEditableRecord } from '../../hooks/useEditableRecord';
import { updateCoffeeTree } from '../../services/gis/getCoffeeMarkers';
import { formControlStyles } from '../../styles/common/formControlStyle';
import { treeFormStyles } from '../../styles/farm/treeFormStyle';
import { COLORS } from '../../styles/theme';
import { CoffeeTree } from '../../types/GISTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { formatDate } from '../../utils/dateFormatter';

const VARIETIES: PillOption<CoffeeTree['coffeeType']>[] = [
    { value: 'arabica', label: 'Arabica', tint: COLORS.arabicaGreenDeep },
    { value: 'robusta', label: 'Robusta', tint: COLORS.amber },
]

/**
 * "unknown" is missing on purpose: it is what a tree starts as before anyone
 * has looked at it, not something a farmer standing in front of one chooses.
 */
const HEALTH_STATUSES: PillOption<CoffeeTree['healthStatus']>[] = [
    { value: 'healthy', label: 'Healthy', tint: COLORS.arabicaGreen },
    { value: 'monitor', label: 'Monitor', tint: COLORS.amber },
    { value: 'diseased', label: 'Diseased', tint: COLORS.dangerInk },
]

const NAME_REQUIRED = 'Tree name is required'

type TreeFormRoute = RouteProp<RootStackParams, 'TreeForm'>;
type TreeFormNav = StackNavigationProp<RootStackParams, 'TreeForm'>;

/**
 * Edits a tree that is already documented.
 *
 * The record arrives through navigation rather than being fetched: the map
 * and the details screen already hold it, and the API has no route for one
 * tree on its own.
 */
export default function TreeFormScreen() {

    const navigation = useNavigation<TreeFormNav>()
    const { tree } = useRoute<TreeFormRoute>().params

    const load = useCallback(() => Promise.resolve(tree), [tree])
    const save = useCallback(
        (value: CoffeeTree) => updateCoffeeTree(value.farmId, value.id, {
            name: value.name,
            coffeeType: value.coffeeType,
            datePlanted: value.datePlanted,
            healthStatus: value.healthStatus,
            notes: value.notes,
        }),
        [],
    )

    const { data, error, saving, saveFailure, change, save: commit } = useEditableRecord<CoffeeTree>({
        load,
        save,
        loadError: 'Could not open this tree',
        saveError: 'Could not save this tree. The edit endpoint is not on the server yet.',
    })

    const [showDatePicker, setShowDatePicker] = useState(false)

    const nameError = data && !data.name.trim() ? NAME_REQUIRED : null

    async function handleSave() {
        if (!data || nameError) return

        // The details screen holds the tree as a route param, so it has to be
        // handed the edited copy - there is no refetch to pick it up.
        if (await commit()) navigation.popTo('TreeDetails', { tree: data }, { merge: true })
    }

    return (
        <FormScreen
            title="Edit Tree"
            onBack={() => navigation.goBack()}
            error={error}
            saveError={saveFailure}
            hasData={Boolean(data)}
            actions={
                <ActionButton
                    label="Save changes"
                    icon="check"
                    onPress={handleSave}
                    loading={saving}
                    disabled={Boolean(nameError)}
                />
            }
        >
            <FormField label="Tree Name" required error={nameError}>
                <AppTextInput
                    value={data?.name ?? ''}
                    onChangeText={(text) => change('name', text)}
                    placeholder="Enter tree name"
                    mode="flat"
                />
            </FormField>

            <FormField label="Coffee Type">
                <OptionPills
                    options={VARIETIES}
                    selected={data?.coffeeType ?? 'arabica'}
                    onSelect={(value) => change('coffeeType', value)}
                />
            </FormField>

            <FormField label="Health Status">
                <OptionPills
                    options={HEALTH_STATUSES}
                    selected={data?.healthStatus ?? 'unknown'}
                    onSelect={(value) => change('healthStatus', value)}
                />
            </FormField>

            <FormField label="Date Planted">
                <Pressable
                    style={treeFormStyles.dateField}
                    onPress={() => setShowDatePicker(true)}
                >
                    <Text style={treeFormStyles.dateText}>
                        {data ? formatDate(data.datePlanted) : ''}
                    </Text>
                </Pressable>

                {showDatePicker && data && (
                    <DateTimePicker
                        value={data.datePlanted}
                        mode="date"
                        maximumDate={new Date()}
                        onChange={(_, picked) => {
                            setShowDatePicker(false)
                            if (picked) change('datePlanted', picked)
                        }}
                    />
                )}
            </FormField>

            <FormField label="Notes">
                <AppTextInput
                    value={data?.notes ?? ''}
                    onChangeText={(text) => change('notes', text)}
                    placeholder="Anything worth recording about this tree..."
                    mode="flat"
                    multiline
                    numberOfLines={4}
                    style={formControlStyles.textArea}
                />
            </FormField>
        </FormScreen>
    )
}
