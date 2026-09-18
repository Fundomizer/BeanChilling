import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ActivityIndicator, TouchableOpacity, View } from 'react-native';
import GetLocation, { isLocationError, LocationErrorCode } from 'react-native-get-location';
import { Snackbar, Text } from 'react-native-paper';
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
import { formatCoordinates } from '../../utils/coordinatesFormatter';

const LOCATION_TIMEOUT_MS = 60000

const LOCATION_ERRORS: Record<LocationErrorCode, string> = {
    UNAUTHORIZED: 'Could not use your location - permission is off in Settings',
    UNAVAILABLE: 'Could not use your location - it is turned off on this device',
    TIMEOUT: 'Could not find your location in time - try again in an open area',
    CANCELLED: 'Location request was cancelled',
}

const UNKNOWN_LOCATION_ERROR = 'Could not get your location'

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
    const [locationError, setLocationError] = useState<string | null>(null);

    async function handleSave() {
        if (await save()) navigation.goBack()
    }

    async function handleDelete() {
        if (await remove()) navigation.goBack()
    }

    function handleUseCurrentLocation() {
        setLocating(true);
        setLocationError(null);

        GetLocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: LOCATION_TIMEOUT_MS,
        })
            .then(location => {
                const { latitude, longitude } = location;
                change('coordinates', [longitude, latitude]);
            })
            .catch(reason => {
                setLocationError(
                    isLocationError(reason) ? LOCATION_ERRORS[reason.code] : UNKNOWN_LOCATION_ERROR,
                );
            })
            .finally(() => {
                setLocating(false);
            });
    }

    function handleClickOnMap() {
        navigation.navigate('ChooseLocation')
    }

    return (
        <>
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
                            placeholder="Enter farm address"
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
                            value={formatCoordinates(data?.coordinates)}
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

            <Snackbar
                visible={Boolean(locationError)}
                onDismiss={() => setLocationError(null)}
                duration={Snackbar.DURATION_MEDIUM}
            >
                {locationError}
            </Snackbar>
        </>
    )
}
