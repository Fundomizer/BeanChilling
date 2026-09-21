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
import { useFarm } from "../../hooks/useFarm";
import { useResource } from "../../hooks/useResource";
import { createCoffeeTree, getCoffeeMarkers } from "../../services/gis/getCoffeeMarkers";
import { getMapStyles } from "../../services/gis/getMapStyles";
import { mapScreenStyles } from "../../styles/farm/mapScreenStyle";
import { COLORS } from "../../styles/theme";
import { CoffeeTree, MapStyle } from "../../types/GISTypes";
import { RootStackParams } from "../../types/navigationTypes";


type MapScreenNavigationProp = StackNavigationProp<RootStackParams, 'ViewMap'>;

export type OtherTreeDetails = {
    coffeeType: CoffeeTree['coffeeType'],
    name: string,
    datePlanted: Date,
    // Not persisted by the backend yet (no Dropbox/photo-storage integration
    // -- see coffee_tree_service.py's notes), so these only last for this
    // app session: merged onto the saved tree locally in handleSaveTree,
    // not sent to or returned by the API.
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
    const { data: coffeeMarkers, setData: setCoffeeMarkers } = useResource<CoffeeTree[]>(
        loadCoffeeMarkers,
        "Could not load this farm's coffee trees",
    )

    const mapStyles = getMapStyles()
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles[0]);
    const [styleIndex, setStyleIndex] = useState<number>(1)

    // Manual geotagging flow
    const [geotagMode, setGeotagMode] = useState<boolean>(false)
    const [pendingCoords, setPendingCoords] = useState<[number, number] | null>(null)
    const [addTreeSheetVisible, setAddTreeSheetVisible] = useState<boolean>(false)
    const [saveTreeError, setSaveTreeError] = useState<string | null>(null)



    function handleCycleStyle() {
        const crntStyle = mapStyles[styleIndex]
        setMapStyle(crntStyle)
        setStyleIndex((styleIndex === mapStyles.length - 1) ? 0 : styleIndex + 1)
    }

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

        try {
            const savedTree = await createCoffeeTree(farm.id, {
                name,
                coffeeType: details.coffeeType,
                datePlanted: details.datePlanted,
                coordinates: pendingCoords,
            })
            // Photos aren't persisted server-side yet, so they're attached
            // here rather than round-tripped through the API -- gone on
            // reload until Dropbox storage exists.
            const savedTreeWithPhotos: CoffeeTree = {
                ...savedTree,
                treePhotoUri: details.treePhotoUri,
                leafPhotoUri: details.leafPhotoUri,
            }
            setCoffeeMarkers([...(coffeeMarkers ?? []), savedTreeWithPhotos]);
            setPendingCoords(null);
            setAddTreeSheetVisible(false);
        } catch {
            setSaveTreeError('Could not save this tree. Check your connection and try again.')
        }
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
                mapStyle={mapStyle!}
                coffeeMarkers={coffeeMarkers ?? []}
                handlePinPress={handleTreePress}
                handleMapPress={handleGeotagMapPress}
            />

            <View style={mapScreenStyles.menu}>
                <Pressable onPress={handleCycleStyle} style={mapScreenStyles.styleButton}>
                    <Text style={mapScreenStyles.styleButtonLabel}>{mapStyle.name}</Text>
                </Pressable>
            </View>
            {!geotagMode && !addTreeSheetVisible &&
                (<MapFabMenu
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
                ></FarmMapFooter>
            </View>

            <Snackbar
                visible={geotagMode}
                onDismiss={handleCancelManualGeotagPress}
                duration={Snackbar.DURATION_MEDIUM}
                style={mapScreenStyles.geotagToast}
                action={{
                    label: 'Cancel',
                    onPress: handleCancelManualGeotagPress,
                    textColor: COLORS.onTabBar,
                }}
            >
                Tap on the map to place a tree marker
            </Snackbar>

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
