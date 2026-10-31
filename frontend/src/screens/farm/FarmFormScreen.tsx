import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import GetLocation, { isLocationError, LocationErrorCode } from 'react-native-get-location';
import { Snackbar, Text } from 'react-native-paper';
import ActionButton from '../../components/common/ActionButton';
import FormField from '../../components/common/FormField';
import FormScreen from '../../components/common/FormScreen';
import AppTextInput from '../../components/wrappers/AppTextInput';
import ChipInput from '../../components/common/ChipInput';
import OptionPills from '../../components/common/OptionPills';
import { PROCESSING_METHODS } from '../../constants/processingMethods';
import { useFarm } from '../../hooks/useFarm';
import { getAddressForCoordinates } from '../../services/gis/geocoding';
import { farmFormStyles as styles } from '../../styles/farm/farmFormStyle';
import { COLORS } from '../../styles/theme';
import { Farm, FarmErrors, validateFarm } from '../../types/FarmTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { confirmDestructive } from '../../utils/confirmDestructive';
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
 * Add farm and Edit farm are the same fields; only the title, the consent
 * box and the buttons differ, so one screen covers both (Figma "FarmForm").
 */
export default function FarmFormScreen() {
    const navigation = useNavigation<FarmFormNav>()
    const { farmId, pickedCoordinates } = useRoute<FarmFormRoute>().params
    const { data, loading, error, saving, saveFailure, reload, change: setFarmField, save, remove } = useFarm(farmId)

    const isNew = !farmId

    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);
    const [touched, setTouched] = useState(false);
    const [agreed, setAgreed] = useState(false);
    // The consent box only asks to be ticked once "Add farm" was pressed
    const [triedToAdd, setTriedToAdd] = useState(false);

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

    // Only a newly picked point should apply; applyLocation itself is
    // recreated on every render, so it is left out on purpose
    useEffect(() => {
        if (pickedCoordinates) applyLocation(pickedCoordinates)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pickedCoordinates])

    /**
     * Takes a location from either the GPS or the map and renames the farm to
     * match it. Picking a location is deliberate, so it overwrites the address
     * that was there - moving a farm on the map is how the user corrects it.
     * A failed lookup never costs them the coordinates.
     */
    function applyLocation(coordinates: [number, number]) {
        // Filled in for the owner (GPS or the map), so it doesn't count as
        // them having started on the form: missing fields stay unflagged
        setFarmField('coordinates', coordinates)

        getAddressForCoordinates(coordinates)
            .then((address) => {
                if (address) setFarmField('address', address)
            })
            .catch(() => setLocationError(ADDRESS_LOOKUP_ERROR))
    }

    async function handleSave() {
        // Pressing with something missing says what, rather than nothing happening
        setTouched(true)
        setTriedToAdd(true)
        if (!canSave || (isNew && !agreed)) return

        if (await save()) navigation.goBack()
    }

    async function handleDelete() {
        // Takes every tree and harvest record on the farm with it, so the count
        // is spelled out rather than left to the word "farm"
        const trees = Number(String(data?.treeCount ?? '').replace(/,/g, '')) || 0
        const confirmed = await confirmDestructive({
            title: `Delete ${data?.name || 'this farm'}?`,
            message: `This removes the farm, its ${trees === 1 ? '1 tree' : `${trees} trees`} and all of its harvest `
                + `records. The printed QR tags on its trees will stop working. You can't undo this.`,
            confirmLabel: 'Delete farm',
        })
        if (!confirmed) return

        // Its Farm details is underneath and the farm is gone: back to My farms
        if (await remove()) navigation.popTo('Home', { screen: 'Farms' })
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

    // A new farm starts at the owner's current location (Figma "Add farm"):
    // they are usually standing on it, and the pin moves it otherwise
    const startedLocating = useRef(false)
    useEffect(() => {
        if (!isNew || !data || data.coordinates || startedLocating.current) return
        startedLocating.current = true
        handleUseCurrentLocation()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isNew, data])

    function handleClickOnMap() {
        navigation.navigate('ChooseLocation', { farmId, coordinates: data?.coordinates })
    }

    return (
        <>
            <FormScreen
                title={isNew ? 'Add farm' : 'Edit farm'}
                onBack={() => navigation.goBack()}
                loading={loading}
                error={error}
                onRetry={reload}
                hasData={Boolean(data)}
                saveError={saveFailure}
                actions={
                    isNew ? (
                        <ActionButton
                            label="Add farm"
                            tone="brand"
                            shape="pill"
                            height={56}
                            onPress={handleSave}
                            loading={saving}
                        />
                    ) : (
                        <>
                            <Pressable onPress={handleDelete} disabled={saving} style={styles.deleteButton} accessibilityRole="button">
                                <MaterialDesignIcons name="trash-can-outline" size={22} color={COLORS.dangerInk} />
                                <Text style={styles.deleteLabel}>Delete farm</Text>
                            </Pressable>
                            <ActionButton
                                label="Save changes"
                                icon="check"
                                tone="brand"
                                shape="pill"
                                height={56}
                                onPress={handleSave}
                                loading={saving}
                            />
                        </>
                    )
                }
            >
                <FormField label="Farm name" hint="Full farm name" required error={errors.name}>
                    <View>
                        <AppTextInput
                            value={data?.name ?? ''}
                            onChangeText={(text) => change('name', text)}
                            placeholder="Enter farm name"
                            mode="flat"
                            contentStyle={!isNew && data?.code ? styles.nameWithCode : undefined}
                        />
                        {/* The code is the farm's, set by the server: shown, never edited */}
                        {!isNew && data?.code ? (
                            <Text style={styles.codeSuffix} pointerEvents="none">{`· ${data.code}`}</Text>
                        ) : null}
                    </View>
                </FormField>

                {/* Location comes first: setting it fills in the address below,
                    which the farmer then only needs to check or correct */}
                <FormField
                    label="Location"
                    required
                    error={errors.coordinates}
                    helper={data?.coordinates ? 'Tap the pin to move it or pick a new spot on the map.' : undefined}
                >
                    <Pressable
                        onPress={handleClickOnMap}
                        style={[styles.locationField, errors.coordinates && styles.fieldInvalid]}
                        accessibilityRole="button"
                        accessibilityLabel="Pick the farm's location on the map"
                    >
                        {locating
                            ? <ActivityIndicator size="small" color={COLORS.rdPrimary} />
                            : <Text style={data?.coordinates ? styles.locationValue : styles.locationPlaceholder}>
                                {data?.coordinates ? formatCoordinates(data.coordinates) : 'No location yet'}
                            </Text>}
                        <MaterialDesignIcons name="map-marker-outline" size={24} color={COLORS.rdPrimary} />
                    </Pressable>
                    {!data?.coordinates && !locating && (
                        <Pressable onPress={handleUseCurrentLocation} accessibilityRole="button" hitSlop={8}>
                            <Text style={styles.link}>Use current location</Text>
                        </Pressable>
                    )}
                </FormField>

                <FormField
                    label="Farm address"
                    hint="Filled in from the location. Edit it if needed."
                    required
                    error={errors.address}
                >
                    <AppTextInput
                        value={data?.address ?? ''}
                        onChangeText={(text) => change('address', text)}
                        placeholder="Fills in after you add the location"
                        mode="flat"
                    />
                </FormField>

                {/* What roasters buy on, shown on the farm's public page. All optional */}
                <FormField label="Altitude (metres)" hint="Optional. Height above sea level, like 1400.">
                    <AppTextInput
                        value={data?.altitude ?? ''}
                        onChangeText={(text) => change('altitude', text.replace(/[^\d]/g, ''))}
                        placeholder="For example 1400"
                        keyboardType="number-pad"
                        mode="flat"
                    />
                </FormField>

                <FormField label="Varieties grown" hint="Optional. Type one, like Typica or Catimor, then add it.">
                    <ChipInput
                        values={data?.varieties ?? []}
                        onAdd={(variety) => change('varieties', [...(data?.varieties ?? []), variety])}
                        onRemove={(variety) => change('varieties', (data?.varieties ?? []).filter((v) => v !== variety))}
                        placeholder="Add a variety"
                    />
                </FormField>

                <FormField label="Processing" hint="Optional. Tick every method you use.">
                    <OptionPills
                        options={PROCESSING_METHODS}
                        selected={data?.processingMethods ?? []}
                        onSelect={(method) => {
                            const current = data?.processingMethods ?? []
                            change('processingMethods', current.includes(method)
                                ? current.filter((m) => m !== method)
                                : [...current, method])
                        }}
                    />
                </FormField>

                <FormField label="">
                    <Pressable
                        onPress={() => change('forSale', !data?.forSale)}
                        style={styles.consentRow}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: Boolean(data?.forSale) }}
                    >
                        <MaterialDesignIcons
                            name={data?.forSale ? 'checkbox-marked' : 'checkbox-blank-outline'}
                            size={28}
                            color={data?.forSale ? COLORS.rdPrimary : COLORS.rdBorder}
                        />
                        <Text style={styles.consentText}>
                            I have coffee for sale. Roasters see a "For sale" tag on this farm.
                        </Text>
                    </Pressable>
                </FormField>

                {/* Anyone can browse farms without an account, so the owner
                    agrees to that before a farm goes up (Figma "Add farm") */}
                {isNew && (
                    <FormField label="" error={triedToAdd && !agreed ? 'Tick the box to agree before adding the farm.' : undefined}>
                        <Pressable
                            onPress={() => setAgreed((value) => !value)}
                            style={styles.consentRow}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: agreed }}
                        >
                            <MaterialDesignIcons
                                name={agreed ? 'checkbox-marked' : 'checkbox-blank-outline'}
                                size={28}
                                color={agreed ? COLORS.rdPrimary : COLORS.rdBorder}
                            />
                            <Text style={styles.consentText}>
                                I understand that this farm's location, tree photos and my contact details{' '}
                                <Text style={styles.consentStrong}>will be visible to anyone who opens the app</Text>.
                                I can hide my contact details later in Profile {'>'} Edit information, or delete the farm.
                            </Text>
                        </Pressable>
                    </FormField>
                )}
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
