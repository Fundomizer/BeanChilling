import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Animated, Pressable, Text, View } from "react-native";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import { Snackbar } from "react-native-paper";
import type { CameraRef } from "@maplibre/maplibre-react-native";
import ScreenHeader from "../../components/common/ScreenHeader";
import AddTreeSheet from "../../components/farm/AddTreeSheet";
import FarmMapFooter from "../../components/farm/FarmMapFooter";
import Map from "../../components/farm/Map";
import MapFabMenu from "../../components/farm/MapFabMenu";
import MapLegend from "../../components/farm/MapLegend";
import TreeListSheet from "../../components/farm/TreeListSheet";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { useFarm } from "../../hooks/useFarm";
import { useMapStyle } from "../../hooks/useMapStyle";
import { useRefreshOnFocus } from "../../hooks/useRefreshOnFocus";
import { useResource } from "../../hooks/useResource";
import { ApiError, ServerUnreachableError } from "../../services/apiClient";
import { isGuest } from "../../services/auth/session";
import { getConnectivity } from "../../services/offline/connectivity";
import { createCoffeeTree, getCoffeeMarkers, queueNewTree } from "../../services/gis/getCoffeeMarkers";
import { getLatestHarvestForFarm } from "../../services/harvest/getHarvests";
import { uploadTreePhoto } from "../../services/photos/photoStorage";
import { describeApiError } from "../../utils/apiErrorMessage";
import { mapScreenStyles } from "../../styles/farm/mapScreenStyle";
import { COLORS } from "../../styles/theme";
import { CoffeeTree } from "../../types/GISTypes";
import { LeafAttribute } from "../../constants/leafAttributes";
import { HarvestRecord } from "../../types/HarvestTypes";
import { RootStackParams } from "../../types/navigationTypes";


type MapScreenNavigationProp = StackNavigationProp<RootStackParams, 'ViewMap'>;

// Wide enough to see the farm's whole neighbourhood, not just the plot itself
// -- MapLibre otherwise defaults this to the same value as the opening zoom,
// which is a floor equal to the start, i.e. no zooming out at all.
const FARM_MIN_ZOOM = 12
const FARM_ZOOM = 16

export type OtherTreeDetails = {
    coffeeType: CoffeeTree['coffeeType'],
    name: string,
    datePlanted: Date,
    // Read from the phone's own GPS the moment the tree photo was taken (or
    // placed by hand on the map as a fallback) -- see AddTreeSheet.
    coordinates: [number, number],
    address?: string,
    // Local files from the camera/gallery. Saving uploads them to Dropbox
    // (services/photos/photoStorage.ts); only the resulting paths go to the API.
    treePhotoUri?: string,
    leafPhotoUri?: string,
    leafAttributes: LeafAttribute[],
}

/**
 * MapScreen orchestrates the map view, edit tools, and annotation workflow.
 * It manages state for map styles, edit/annotate modes, and annotation storage.
 */
export default function MapScreen() {

    const navigation = useNavigation<MapScreenNavigationProp>()
    const route = useRoute<RouteProp<RootStackParams, 'ViewMap'>>();
    const { farmId } = route.params
    
    const { data: farm } = useFarm(farmId)
    // Browsing without an account: the map and its trees, nothing else
    const guest = isGuest()

    const loadCoffeeMarkers = useCallback(
        (signal?: AbortSignal) => getCoffeeMarkers(farmId, signal),
        [farmId],
    )
    const { data: coffeeMarkers, setData: setCoffeeMarkers, reload: reloadCoffeeMarkers } = useResource<CoffeeTree[]>(
        loadCoffeeMarkers,
        "Could not load this farm's coffee trees",
    )
    // Editing or deleting a tree happens on TreeDetailsScreen, which stays on
    // the nav stack above this one rather than remounting it -- refetch on
    // return so the map/footer reflect the change (same pattern as the
    // Home/Harvest/Profile tabs' useRefreshOnFocus).
    useRefreshOnFocus(reloadCoffeeMarkers)

    // Thesis Figure 33: a roaster's map footer shows the farm's most recent
    // harvest. Fetched unconditionally (cheap, one record) and only passed
    // to FarmMapFooter for a roaster's view, below.
    const loadLatestHarvest = useCallback(
        // Harvests need an account, so a guest doesn't ask
        (signal?: AbortSignal) => guest ? Promise.resolve(null) : getLatestHarvestForFarm(farmId, signal),
        [farmId, guest],
    )
    const { data: latestHarvest, reload: reloadLatestHarvest } = useResource<HarvestRecord | null>(
        loadLatestHarvest,
        "Could not load this farm's harvest info",
    )
    useRefreshOnFocus(reloadLatestHarvest)

    const { mapStyle, cycleStyle } = useMapStyle()
    // The style button sits just above the footer, which grows by this much
    const bottomSpace = useBottomSafeSpace()
    // The button only shows an icon, so a tap names the new style briefly
    const styleNameOpacity = useRef(new Animated.Value(0)).current

    function handleCycleStyle() {
        cycleStyle()
        styleNameOpacity.stopAnimation()
        styleNameOpacity.setValue(1)
        Animated.timing(styleNameOpacity, { toValue: 0, delay: 1200, duration: 300, useNativeDriver: true }).start()
    }

    // Add Coffee Tree flow. The sheet reads its own location from the phone's
    // GPS the moment the tree photo is taken (see AddTreeSheet); geotagMode
    // here is only the fallback for when that can't be had -- tapping the map
    // by hand -- reached via AddTreeSheet's onRequestManualPin.
    const [geotagMode, setGeotagMode] = useState<boolean>(false)
    const [manualPin, setManualPin] = useState<[number, number] | null>(null)
    const [addTreeSheetVisible, setAddTreeSheetVisible] = useState<boolean>(false)
    // Bumped only when a genuinely new tree starts (the FAB press below), so
    // AddTreeSheet resets its fields then and only then -- see its own doc.
    const [treeSessionKey, setTreeSessionKey] = useState(0)
    const [saveTreeError, setSaveTreeError] = useState<string | null>(null)
    const [treeListVisible, setTreeListVisible] = useState<boolean>(false)

    const cameraRef = useRef<CameraRef>(null)

    /** Opens the sheet for a brand-new tree -- resets its fields via the session key. */
    function handleAddTreePress() {
        setManualPin(null)
        setTreeSessionKey((key) => key + 1)
        setAddTreeSheetVisible(true)
    }

    /** The sheet couldn't get a GPS fix (or the farmer wants to nudge the pin) -- fall back to tapping the map. */
    function handleRequestManualPin() {
        setAddTreeSheetVisible(false)
        setGeotagMode(true)
    }

    function handleCancelManualGeotagPress() {
        setGeotagMode(false)
        // Resume the sheet exactly as the farmer left it -- no new pin, no reset
        setAddTreeSheetVisible(true)
    }

    function handleGeotagMapPress(event: any) {
        if (!geotagMode) return;

        const { geometry } = event
        setManualPin([geometry.coordinates[0], geometry.coordinates[1]])
        setGeotagMode(false)
        setAddTreeSheetVisible(true)
    }

    function handleCancelAddTree() {
        setManualPin(null);
        setAddTreeSheetVisible(false);
    }

    async function handleSaveTree(details: OtherTreeDetails) {
        if (!farm) return;

        const name = details.name || (details.coffeeType === 'arabica' ? 'Arabica' : 'Robusta')

        // Offline -- or the server dropping out partway -- the tree waits on
        // the phone; the map shows it at once (marked) from the outbox
        const keepOnPhone = async () => {
            await queueNewTree(
                farm.id,
                farm.name,
                {
                    name,
                    coffeeType: details.coffeeType,
                    datePlanted: details.datePlanted,
                    coordinates: details.coordinates,
                    address: details.address,
                    leafAttributes: details.leafAttributes,
                },
                { tree: details.treePhotoUri, leaf: details.leafPhotoUri },
            )
            setAddTreeSheetVisible(false)
            setSaveTreeError("Saved on this phone. It will upload once you're back online and have confirmed its variety.")
        }
        if (getConnectivity() === 'offline') return keepOnPhone()

        // Photos go straight to Dropbox first; the tree then saves with their paths.
        let treePhotoPath: string | undefined
        let leafPhotoPath: string | undefined
        let notice: string | null = null
        try {
            [treePhotoPath, leafPhotoPath] = await Promise.all([
                details.treePhotoUri ? uploadTreePhoto(farm.id, details.treePhotoUri, 'tree') : undefined,
                details.leafPhotoUri ? uploadTreePhoto(farm.id, details.leafPhotoUri, 'leaf') : undefined,
            ])
        } catch (cause) {
            if (cause instanceof ServerUnreachableError) return keepOnPhone()
            if (cause instanceof ApiError && cause.status === 503) {
                // The server has no Dropbox credentials yet. Don't lose the tree
                // over that: save it without photos and say so.
                notice = 'Tree saved without its photos - photo storage is not set up on the server yet.'
            } else {
                setSaveTreeError('Could not upload the photos. Check your connection and try again.')
                return
            }
        }

        try {
            const savedTree = await createCoffeeTree(farm.id, {
                name,
                coffeeType: details.coffeeType,
                datePlanted: details.datePlanted,
                coordinates: details.coordinates,
                address: details.address,
                leafAttributes: details.leafAttributes,
                treePhotoPath,
                leafPhotoPath,
            })
            setCoffeeMarkers([...(coffeeMarkers ?? []), savedTree]);
            setAddTreeSheetVisible(false);
            if (notice) setSaveTreeError(notice)
        } catch (cause) {
            if (cause instanceof ServerUnreachableError) return keepOnPhone()
            setSaveTreeError(describeApiError(cause, {}, 'Could not save this tree. Check your connection and try again.'))
        }
    }

    function handleLocateTree(tree: CoffeeTree) {
        cameraRef.current?.flyTo(tree.coordinates)
        setTreeListVisible(false)
    }

    function handleTreePress(tree: CoffeeTree) {
        navigation.navigate('TreeDetails', { tree });
    }

    return (
        <View style={mapScreenStyles.parentView}>

            <ScreenHeader
                title={farm?.name ?? 'Farm'}
                left="back"
                onLeftPress={() => navigation.goBack()}
            />

            <View style={mapScreenStyles.mapArea}>
                {farm ? (
                    <Map
                        ref={cameraRef}
                        mapStyle={mapStyle}
                        centre={farm.coordinates}
                        zoom={FARM_ZOOM}
                        minZoom={FARM_MIN_ZOOM}
                        uncontrolledCamera
                        coffeeMarkers={coffeeMarkers ?? []}
                        // While placing a new tree, a tap near an existing one places the pin
                        onPinPress={geotagMode ? undefined : handleTreePress}
                        onMapPress={handleGeotagMapPress}
                    />
                ) : (
                    // Not just cosmetic: mounting the map before the farm's real
                    // coordinates are known would open it on the map's own
                    // placeholder centre, which used to need a forced jump once
                    // the real one arrived. Interacting with the map right as
                    // that jump landed could leave the gesture recognizer
                    // desynced -- the map looked "stuck" until the screen was
                    // reopened. Waiting here means the camera is never moved out
                    // from under a gesture in progress.
                    <View style={mapScreenStyles.mapLoading}>
                        <ActivityIndicator size="large" color={COLORS.arabicaGreen} />
                    </View>
                )}
                {/* The "Tap map to place tree" banner floats over this corner */}
                {farm && !geotagMode && <MapLegend trees={coffeeMarkers ?? []} />}
            </View>

            <View
                style={[mapScreenStyles.styleButtonSlot, { bottom: mapScreenStyles.styleButtonSlot.bottom + bottomSpace }]}
                pointerEvents="box-none"
            >
                <Animated.View
                    style={[mapScreenStyles.styleNameChip, { opacity: styleNameOpacity }]}
                    pointerEvents="none"
                    importantForAccessibility="no-hide-descendants"
                >
                    <Text style={mapScreenStyles.styleNameLabel}>{mapStyle.name}</Text>
                </Animated.View>
                <Pressable
                    onPress={handleCycleStyle}
                    style={mapScreenStyles.styleButton}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={`Map style: ${mapStyle.name}. Tap to change it`}
                >
                    <MaterialDesignIcons name={mapStyle.icon as never} size={22} color={COLORS.arabicaGreenDeep} />
                </Pressable>
            </View>
            {/* Scanning a QR code looks the tree up with an account, so a
                guest gets no menu at all */}
            {!guest && !geotagMode && !addTreeSheetVisible &&
                (<MapFabMenu
                    onScanQr={() => navigation.navigate('ScanQr')}
                    // A roaster the farm is shared with can only look, so all
                    // they get is the QR scanner (Figure 33)
                    scanQrOnly={farm?.access === 'viewer'}
                    onManualGeotag={handleAddTreePress}
                    // The scanner lives on its own tab, so hand off to it
                    onScanLeaf={() => navigation.navigate('Home', { screen: 'Scanner' })}
                />)}

            <View>
                {/* Counted from the markers on the map, which a save updates
                    straight away -- the farm record above is fetched once, so
                    its counts would stay stale until the screen reopened. */}
                <FarmMapFooter
                    treeCount={coffeeMarkers ? coffeeMarkers.length : Number(farm?.treeCount) || 0}
                    arabicaCount={coffeeMarkers
                        ? coffeeMarkers.filter((tree) => tree.coffeeType === 'arabica').length
                        : Number(farm?.arabicaCount) || 0}
                    robustaCount={coffeeMarkers
                        ? coffeeMarkers.filter((tree) => tree.coffeeType === 'robusta').length
                        : Number(farm?.robustaCount) || 0}
                    latestHarvest={farm?.access === 'viewer' ? latestHarvest : undefined}
                    onTreesPress={() => setTreeListVisible(true)}
                ></FarmMapFooter>
            </View>

            {geotagMode && (
                <View style={mapScreenStyles.geotagBanner} pointerEvents="box-none">
                    <View style={mapScreenStyles.geotagPrompt}>
                        <Text style={mapScreenStyles.geotagPromptLabel}>Tap map to place tree</Text>
                    </View>

                    <Pressable
                        style={mapScreenStyles.geotagCancel}
                        onPress={handleCancelManualGeotagPress}
                    >
                        <Text style={mapScreenStyles.geotagCancelLabel}>Cancel</Text>
                    </Pressable>
                </View>
            )}

            <TreeListSheet
                visible={treeListVisible}
                farmName={farm?.name ?? 'Farm'}
                trees={coffeeMarkers ?? []}
                onLocate={handleLocateTree}
                onClose={() => setTreeListVisible(false)}
            />

            <Snackbar
                visible={saveTreeError !== null}
                onDismiss={() => setSaveTreeError(null)}
                duration={Snackbar.DURATION_SHORT}
            >
                {saveTreeError}
            </Snackbar>

            <AddTreeSheet
                visible={addTreeSheetVisible}
                sessionKey={treeSessionKey}
                manualPin={manualPin}
                onRequestManualPin={handleRequestManualPin}
                onSave={handleSaveTree}
                onCancel={handleCancelAddTree}
            />

        </View>
    )
}
