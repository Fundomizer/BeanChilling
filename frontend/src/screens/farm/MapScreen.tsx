import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Snackbar } from "react-native-paper";
import ScreenHeader from "../../components/common/ScreenHeader";
import AddTreeSheet from "../../components/farm/AddTreeSheet";
import FarmMapFooter from "../../components/farm/FarmMapFooter";
import Map from "../../components/farm/Map";
import MapFabMenu from "../../components/farm/MapFabMenu";
import TreeListSheet from "../../components/farm/TreeListSheet";
import { useFarm } from "../../hooks/useFarm";
import { useMapStyle } from "../../hooks/useMapStyle";
import { useRefreshOnFocus } from "../../hooks/useRefreshOnFocus";
import { useResource } from "../../hooks/useResource";
import { ApiError, ServerUnreachableError } from "../../services/apiClient";
import { getConnectivity } from "../../services/offline/connectivity";
import { createCoffeeTree, getCoffeeMarkers, queueNewTree } from "../../services/gis/getCoffeeMarkers";
import { getLatestHarvestForFarm } from "../../services/harvest/getHarvests";
import { uploadTreePhoto } from "../../services/photos/photoStorage";
import { describeApiError } from "../../utils/apiErrorMessage";
import { mapScreenStyles } from "../../styles/farm/mapScreenStyle";
import { COLORS } from "../../styles/theme";
import { CoffeeTree } from "../../types/GISTypes";
import { HarvestRecord } from "../../types/HarvestTypes";
import { RootStackParams } from "../../types/navigationTypes";


type MapScreenNavigationProp = StackNavigationProp<RootStackParams, 'ViewMap'>;

export type OtherTreeDetails = {
    coffeeType: CoffeeTree['coffeeType'],
    name: string,
    datePlanted: Date,
    // Local files from the camera/gallery. Saving uploads them to Dropbox
    // (services/photos/photoStorage.ts); only the resulting paths go to the API.
    treePhotoUri?: string,
    leafPhotoUri?: string,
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
        (signal?: AbortSignal) => getLatestHarvestForFarm(farmId, signal),
        [farmId],
    )
    const { data: latestHarvest, reload: reloadLatestHarvest } = useResource<HarvestRecord | null>(
        loadLatestHarvest,
        "Could not load this farm's harvest info",
    )
    useRefreshOnFocus(reloadLatestHarvest)

    const { mapStyle, cycleStyle } = useMapStyle()

    // Manual geotagging flow
    const [geotagMode, setGeotagMode] = useState<boolean>(false)
    const [pendingCoords, setPendingCoords] = useState<[number, number] | null>(null)
    const [addTreeSheetVisible, setAddTreeSheetVisible] = useState<boolean>(false)
    const [saveTreeError, setSaveTreeError] = useState<string | null>(null)
    const [treeListVisible, setTreeListVisible] = useState<boolean>(false)

    /**
     * Where the camera sits. Starts on the farm rather than the map's default,
     * and moves when the user locates a tree from the list.
     */
    const [mapCentre, setMapCentre] = useState<[number, number] | undefined>(undefined)



    function handleManualGeotagPress() {
        setGeotagMode(true)
    }

    function handleCancelManualGeotagPress() {
        setGeotagMode(false)
    }

    function handleGeotagMapPress(event: any) {
        if (!geotagMode) return;

        const { geometry } = event
        setPendingCoords([geometry.coordinates[0], geometry.coordinates[1]])
        setGeotagMode(false)
        setAddTreeSheetVisible(true)
    }

    function handleCancelAddTree() {


        setPendingCoords(null);
        setAddTreeSheetVisible(false);
    }

    async function handleSaveTree(details: OtherTreeDetails) {
        if (!pendingCoords || !farm) return;

        const name = details.name || (details.coffeeType === 'arabica' ? 'Arabica' : 'Robusta')

        // Offline -- or the server dropping out partway -- the tree waits on
        // the phone; the map shows it at once (marked) from the outbox
        const keepOnPhone = async () => {
            await queueNewTree(
                farm.id,
                farm.name,
                { name, coffeeType: details.coffeeType, datePlanted: details.datePlanted, coordinates: pendingCoords },
                { tree: details.treePhotoUri, leaf: details.leafPhotoUri },
            )
            setPendingCoords(null)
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
                coordinates: pendingCoords,
                treePhotoPath,
                leafPhotoPath,
            })
            setCoffeeMarkers([...(coffeeMarkers ?? []), savedTree]);
            setPendingCoords(null);
            setAddTreeSheetVisible(false);
            if (notice) setSaveTreeError(notice)
        } catch (cause) {
            if (cause instanceof ServerUnreachableError) return keepOnPhone()
            setSaveTreeError(describeApiError(cause, {}, 'Could not save this tree. Check your connection and try again.'))
        }
    }

    function handleLocateTree(tree: CoffeeTree) {
        setMapCentre(tree.coordinates)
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

            <Map
                mapStyle={mapStyle}
                centre={mapCentre ?? farm?.coordinates}
                coffeeMarkers={coffeeMarkers ?? []}
                onPinPress={handleTreePress}
                onMapPress={handleGeotagMapPress}
            />

            <View style={mapScreenStyles.menu}>
                <Pressable onPress={cycleStyle} style={mapScreenStyles.styleButton}>
                    <Text style={mapScreenStyles.styleButtonLabel}>{mapStyle.name}</Text>
                </Pressable>
            </View>
            {!geotagMode && !addTreeSheetVisible &&
                (<MapFabMenu
                    onScanQr={() => navigation.navigate('ScanQr')}
                    // A roaster the farm is shared with can only look, so all
                    // they get is the QR scanner (Figure 33)
                    scanQrOnly={farm?.access === 'viewer'}
                    onManualGeotag={handleManualGeotagPress}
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
                coordinates={pendingCoords}
                onSave={handleSaveTree}
                onCancel={handleCancelAddTree}
            />

        </View>
    )
}
