import { View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import FormScreen from '../../components/common/FormScreen';
import FormField from '../../components/common/FormField';
import ChipInput from '../../components/common/ChipInput';
import ActionButton from '../../components/common/ActionButton';
import AppTextInput from '../../components/wrappers/AppTextInput';
import IconButton from '../../components/common/IconButton';
import { useFarm } from '../../hooks/useFarm';
import { RootStackParams } from '../../types/navigationTypes';
import { formControlStyles } from '../../styles/common/formControlStyle';

type FarmFormRoute = RouteProp<RootStackParams, 'FarmForm'>;
type FarmFormNav = StackNavigationProp<RootStackParams, 'FarmForm'>;

/**
 * Add Farm and Edit Farm are the same fields; only the title and the buttons
 * differ, so one screen covers both.
 */
export default function FarmFormScreen() {
    const navigation = useNavigation<FarmFormNav>()
    const { farmId } = useRoute<FarmFormRoute>().params
    const { data, loading, error, saving, reload, change, save, remove } = useFarm(farmId)

    const isNew = !farmId

    async function handleSave() {
        if (await save()) navigation.goBack()
    }

    async function handleDelete() {
        if (await remove()) navigation.goBack()
    }

    return (
        <FormScreen
            title={isNew ? 'Add Farm' : 'My Farm'}
            onBack={() => navigation.goBack()}
            loading={loading}
            error={error}
            onRetry={reload}
            hasData={Boolean(data)}
            actions={
                isNew ? (
                    <ActionButton label="Add Farm" onPress={handleSave} loading={saving} />
                ) : (
                    <>
                        <ActionButton
                            label="Delete Farm"
                            icon="trash-can-outline"
                            tone="danger"
                            onPress={handleDelete}
                            disabled={saving}
                        />
                        <ActionButton
                            label="Save changes"
                            icon="check"
                            onPress={handleSave}
                            loading={saving}
                        />
                    </>
                )
            }
        >
            <FormField label="Farm Name">
                <AppTextInput
                    value={data?.name ?? ''}
                    onChangeText={(text) => change('name', text)}
                    placeholder="Enter farm name"
                    mode="flat"
                />
            </FormField>

            <FormField label="Farm Owner">
                <AppTextInput
                    value={data?.ownerName ?? ''}
                    onChangeText={(text) => change('ownerName', text)}
                    placeholder="Enter farm owner"
                    mode="flat"
                />
            </FormField>

            <FormField label="Permissions">
                <ChipInput
                    values={data?.permissions ?? []}
                    onAdd={(entry) => change('permissions', [...(data?.permissions ?? []), entry])}
                    onRemove={(entry) =>
                        change('permissions', (data?.permissions ?? []).filter((v) => v !== entry))
                    }
                    placeholder="Add permissions"
                />
            </FormField>

            <FormField label="Location">
                <View style={formControlStyles.withTrailing}>
                    <AppTextInput
                        value={data?.address ?? ''}
                        onChangeText={(text) => change('address', text)}
                        placeholder="Select Location"
                        mode="flat"
                        style={formControlStyles.grow}
                    />
                    {/* TODO open the map picker once that flow exists */}
                    <IconButton name="map-marker" label="Pick on the map" onPress={() => {}} size={20} />
                </View>
            </FormField>

            <FormField label="Farming Practices">
                <AppTextInput
                    value={data?.farmingPractices ?? ''}
                    onChangeText={(text) => change('farmingPractices', text)}
                    placeholder="Describe your farming practices (e.g., irrigation, fertilization, pest control, harvesting methods)..."
                    mode="flat"
                    multiline
                    numberOfLines={5}
                    style={formControlStyles.textArea}
                />
            </FormField>
        </FormScreen>
    )
}
