import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Snackbar } from "react-native-paper";
import ScreenHeader from "../../components/common/ScreenHeader";
import AddTreeSheet from "../../components/farm/AddTreeSheet";
import FarmMapFooter from "../../components/farm/FarmMapFooter";
import Map from "../../components/farm/Map";
import MapFabMenu from "../../components/farm/MapFabMenu";
import { getMapStyles } from "../../services/gis/getMapStyles";
import { SPACING } from "../../styles/theme";
import { CoffeeTree, MapStyle } from "../../types/gisTypes";
import { RootStackParams } from "../../types/navigationTypes";


type MapScreenNavigationProp = StackNavigationProp<RootStackParams, 'ViewMap'>;

export type OtherTreeDetails = {
    coffeeType: CoffeeTree['coffeeType'],
    name: string,
    datePlanted: Date,
}

/**
 * MapScreen orchestrates the map view, edit tools, and annotation workflow.
 * It manages state for map styles, edit/annotate modes, and annotation storage.
 */
export default function MapScreen() {

    const navigation = useNavigation<MapScreenNavigationProp>()
    const route = useRoute<RouteProp<RootStackParams, 'ViewMap'>>();
    const farm = route.params.farm;

    const mapStyles = getMapStyles()
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles[0]);
    const [styleIndex, setStyleIndex] = useState<number>(1)

    // Editing
    const [mapAnnotations, setMapAnnotations] = useState<CoffeeTree[]>(farm.trees)

    // Manual geotagging flow
    const [geotagMode, setGeotagMode] = useState<boolean>(false)
    const [pendingCoords, setPendingCoords] = useState<[number, number] | null>(null)
    const [addTreeSheetVisible, setAddTreeSheetVisible] = useState<boolean>(false)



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

        console.log("Press event: ", event)
        const { geometry } = event
        setPendingCoords([geometry.coordinates[0], geometry.coordinates[1]])
        setGeotagMode(false)
        setAddTreeSheetVisible(true)
    }

    function handleCancelAddTree() {


        setPendingCoords(null);
        setAddTreeSheetVisible(false);
    }

    function handleSaveTree(details: OtherTreeDetails) {
        if (!pendingCoords) return;

        const newTree: CoffeeTree = {
            id: Date.now(),
            coordinates: pendingCoords,
            name: details.name || (details.coffeeType === 'arabica' ? 'Arabica' : 'Robusta'),
            coffeeType: details.coffeeType,
            farm: farm.name,
            datePlanted: details.datePlanted,
            dateDocumented: new Date(details.datePlanted),
            treeAge: '0 months',
            healthStatus: 'unknown',
            qrCode: `TREE-${Date.now()}`,
            farmId: farm.id
        };

        setMapAnnotations([...mapAnnotations, newTree]);
        setPendingCoords(null);
        setAddTreeSheetVisible(false);
    }

    function handleTreePress(tree: CoffeeTree) {
        navigation.navigate('TreeDetails', { tree });
    }

    return (
        <View style={container.parentView}>

            <ScreenHeader
                title="Farm Name Here" // TODO
                left="back"
                onLeftPress={() => navigation.goBack()}
            />

            <Map
                mapStyle={mapStyle!}
                coffeePins={mapAnnotations}
                handlePinPress={handleTreePress}
                handleMapPress={handleGeotagMapPress}
            />

            <View style={container.menu}>
                <Pressable onPress={handleCycleStyle} style={container.styleButton}>
                    <Text style={container.styleButtonLabel}>{mapStyle.name ?? 'Switch Style'}</Text>
                </Pressable>
            </View>
            {!geotagMode && !addTreeSheetVisible &&
                (<MapFabMenu
                    onManualGeotag={handleManualGeotagPress}
                    onScanLeaf={() => null}
                />)}

            <View>
                <FarmMapFooter
                    treeCount={farm.treeCount}
                    arabicaCount={farm.arabicaCount}
                    robustaCount={farm.robustaCount}
                ></FarmMapFooter>
            </View>

            <Snackbar
                visible={geotagMode}
                onDismiss={handleCancelManualGeotagPress}
                duration={Snackbar.DURATION_MEDIUM}
                style={container.geotagToast}
                action={{
                    label: 'Cancel',
                    onPress: handleCancelManualGeotagPress,
                    textColor: "#FFFFFF",
                }}
            >
                Tap on the map to place a tree marker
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

const container = StyleSheet.create({ // TODO move this in an external style sheet
    parentView: {
        flex: 1,
    },
    menu: {
        display: "flex",
        flexDirection: "row",
        gap: SPACING.container.elementSpacing,
        position: "absolute",
        top: 80,
        right: 60,
    },
    editbar: {
        position: "absolute",
        bottom: 10,
        height: 20
    },
    styleButton: {
        backgroundColor: "rgba(20, 24, 20, 0.75)",
        borderRadius: 16,
        paddingVertical: 8,
        paddingHorizontal: 14,
    },
    styleButtonLabel: {
        color: "#FFFFFF",
        fontSize: 12,
        fontWeight: "600",
    },
    geotagToast: {
        backgroundColor: 'rgba(20, 24, 20, 0.9)',
        borderRadius: 20,
        marginHorizontal: 60,

    },
})
