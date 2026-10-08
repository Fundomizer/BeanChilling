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
import { confirmDestructive } from '../../utils/confirmDestructive';
import { getAddressForCoordinates } from '../../services/gis/geocoding';
import { formControlStyles } from '../../styles/common/formControlStyle';
import { Farm, FarmErrors, validateFarm } from '../../types/FarmTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { useEffect, useState } from 'react';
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

const ADDRESS_LOOKUP_ERROR = 'Could not look up the address - you can type it in'

type FarmFormRoute = RouteProp<RootStackParams, 'FarmForm'>;
type FarmFormNav = StackNavigationProp<RootStackParams, 'FarmForm'>;

/**
 * Add Farm and Edit Farm are the same fields; only the title and the buttons
 * differ, so one screen covers both.
 */
export default function FarmFormScreen() {
    const navigation = useNavigation<FarmFormNav>()
    const { farmId, pickedCoordinates } = useRoute<FarmFormRoute>().params
    const { data, loading, error, saving, saveFailure, reload, change: setFarmField, save, remove } = useFarm(farmId)

    const isNew = !farmId

    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);
    const [touched, setTouched] = useState(false);

    const missing = data ? validateFarm(data) : {}
    const canSave = !Object.keys(missing).length

    /**
     * A blank Add Farm screen has every field missing, and colouring it all red
     * before the user has done anything is shouting at them. An existing farm
     * is different: if its record is already incomplete, say so on arrival,
     * because the greyed-out button is otherwise unexplained.
     */
    const errors: FarmErrors = touched || !isNew ? missing : {}

    function change<K extends keyof Farm>(field: K, value: Farm[K]) {
        setFarmField(field, value)
        setTouched(true)
    }

    useEffect(() => {
        if (pickedCoordinates) applyLocation(pickedCoordinates)
    }, [pickedCoordinates])

    /**
     * Takes a location from either the GPS or the map and renames the farm to
     * match it. Picking a location is deliberate, so it overwrites the address
     * that was there - moving a farm on the map is how the user corrects it.
     * A failed lookup never costs them the coordinates.
     */
    function applyLocation(coordinates: [number, number]) {
        change('coordinates', coordinates)

        getAddressForCoordinates(coordinates)
            .then((address) => {
                if (address) change('address', address)
            })
            .catch(() => setLocationError(ADDRESS_LOOKUP_ERROR))
    }

    async function handleSave() {
        if (!canSave) return

        if (await save()) navigation.goBack()
    }

    async function handleDelete() {
        // Takes every tree and harvest record on the farm with it, so the count
        // is spelled out rather than left to the word "farm"
        const trees = Number(data?.treeCount) || 0
        const confirmed = await confirmDestructive({
            title: `Delete "${data?.name || 'this farm'}"?`,
            message: `This also deletes its ${trees === 1 ? '1 tree' : `${trees} trees`} and all of its `
                + `harvest records, and roasters you shared it with lose access. This can't be undone.`,
            confirmLabel: 'Delete farm',
        })
        if (!confirmed) return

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
                applyLocation([longitude, latitude]);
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
        navigation.navigate('ChooseLocation', { farmId, coordinates: data?.coordinates })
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
                saveError={saveFailure}
                actions={
                    isNew ? (
                        <ActionButton
                            label="Add Farm"
                            onPress={handleSave}
                            loading={saving}
                            disabled={!canSave}
                        />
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
                                disabled={!canSave}
                            />
                        </>
                    )
                }
            >
                <FormField label="Farm Name" hint="Full farm name" required error={errors.name}>
                    <AppTextInput
                        value={data?.name ?? ''}
                        onChangeText={(text) => change('name', text)}
                        placeholder="Enter farm name"
                        mode="flat"
                    />
                </FormField>

                <FormField label="Farm Owner" required error={errors.ownerName}>
                    <AppTextInput
                        value={data?.ownerName ?? ''}
                        onChangeText={(text) => change('ownerName', text)}
                        placeholder="Enter farm owner"
                        mode="flat"
                    />
                </FormField>

                <FormField label="Roaster Access">
                    <ChipInput
                        values={data?.permissions ?? []}
                        onAdd={(entry) => change('permissions', [...(data?.permissions ?? []), entry])}
                        onRemove={(entry) =>
                            change('permissions', (data?.permissions ?? []).filter((v) => v !== entry))
                        }
                        placeholder="Add a roaster's email"
                        keyboardType="email-address"
                    />
                    <Text style={formControlStyles.hint}>
                        Coffee roasters with these emails can view this farm's map, trees and harvests. They cannot change anything.
                    </Text>
                </FormField>

                {/* Location comes first: setting it fills in the address below,
                    which the farmer then only needs to check or correct */}
                <FormField label="Location" required error={errors.coordinates}>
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

                <FormField
                    label="Farm Address"
                    hint="Street, barangay, municipality, province"
                    required
                    error={errors.address}
                >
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
