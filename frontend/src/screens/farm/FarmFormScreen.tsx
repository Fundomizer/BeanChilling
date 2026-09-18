import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ActivityIndicator, TouchableOpacity, View } from 'react-native';
import GetLocation from 'react-native-get-location';
import { Text } from 'react-native-paper';
import ActionButton from '../../components/common/ActionButton';
import ChipInput from '../../components/common/ChipInput';
import FormField from '../../components/common/FormField';
import FormScreen from '../../components/common/FormScreen';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { useFarm } from '../../hooks/useFarm';
import { formControlStyles } from '../../styles/common/formControlStyle';
import { RootStackParams } from '../../types/navigationTypes';
import { useState } from 'react';
import { COLORS } from '../../styles/theme';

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

    const [locating, setLocating] = useState(false);

    async function handleSave() {
        if (await save()) navigation.goBack()
    }

    async function handleDelete() {
        if (await remove()) navigation.goBack()
    }

    function handleUseCurrentLocation() {
        console.log("Handling map picking")

        setLocating(true);

        GetLocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 60000, // in miliseconds
        })
            .then(location => {
                console.log("Location: ", location);
                const { latitude, longitude } = location;
                change('coordinates', [latitude, longitude]);
            })
            .catch(error => {
                const { code, message } = error;
                console.warn(code, message);
            })
            .finally(() => {
                setLocating(false);
            });
    }

    function handleClickOnMap() {
        navigation.navigate('ChooseLocation')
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

            <FormField label="Address">
                <View style={formControlStyles.withTrailing}>
                    <AppTextInput
                        value={data?.address ?? ''}
                        onChangeText={(text) => change('address', text)}
                        placeholder="Select Location"
                        mode="flat"
                        style={formControlStyles.grow}
                    />

                </View>
            </FormField>

            <FormField label="Location">
                <View style={formControlStyles.withTrailing}>
                    <TouchableOpacity
                        style={formControlStyles.locationButtons}
                        onPress={handleUseCurrentLocation}
                        disabled={locating}
                    >

                        {locating ?
                            <ActivityIndicator
                                size={'small'} color={COLORS.white}
                            ></ActivityIndicator>
                            :
                            <Text style={formControlStyles.locationButtonLabels}>
                                Use Current location
                            </Text>
                        }
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={handleClickOnMap}
                        style={formControlStyles.locationButtons}
                    >
                        <Text style={formControlStyles.locationButtonLabels}>
                            Click on the map
                        </Text>
                    </TouchableOpacity>
                </View>

                <View style={formControlStyles.withTrailing}>
                    <AppTextInput
                        value={
                            data?.coordinates ?
                                `${data?.coordinates[0]}° N, ${data?.coordinates[1]}° E` :
                                'not set'
                        }
                        disabled={true}
                    ></AppTextInput>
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
