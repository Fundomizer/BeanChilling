import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Button, Pressable, StyleSheet, Text, View } from "react-native";
import ScreenHeader from "../../components/common/ScreenHeader";
import AddTreeSheet from "../../components/farm/AddTreeSheet";
import { AnnotationModal } from "../../components/farm/AnnotationModal";
import FarmMapFooter from "../../components/farm/FarmMapFooter";
import Map from "../../components/farm/Map";
import MapFabMenu from "../../components/farm/MapFabMenu";
import { createMapAnnotation, fetchMapAnnotations, fetchMapStyles } from "../../services/gis";
import { SPACING } from "../../styles/theme";
import { CoffeeTree, MapStyle } from "../../types/gisTypes";


/**
 * MapScreen orchestrates the map view, edit tools, and annotation workflow.
 * It manages state for map styles, edit/annotate modes, and annotation storage.
 */
export default function MapScreen() {

    const navigation = useNavigation()
    const mapStyles = fetchMapStyles()
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles[0]);
    const [styleIndex, setStyleIndex] = useState<number>(1)

    // Editing
    const [editMode, setEditMode] = useState<boolean>(false)
    const [annotateMode, setAnnotateMode] = useState<boolean>(false)
    const [mapAnnotations, setMapAnnotations] = useState<CoffeeTree[]>(fetchMapAnnotations())
    const [annotModalVisible, setAnnotModalVisible] = useState<boolean>(false)
    const [annotModalDetails, setAnnotModalDetails] = useState<CoffeeTree | undefined>(undefined);
    const [annotModalReadOnly, setAnnotModalReadOnly] = useState<boolean>(false)
    const [selectedCoords, setSelectedCoords] = useState<[number, number] | undefined | null>()

    // Manual geotagging flow
    const [geotagMode, setGeotagMode] = useState<boolean>(false)
    const [pendingCoords, setPendingCoords] = useState<[number, number] | null>(null)
    const [addTreeSheetVisible, setAddTreeSheetVisible] = useState<boolean>(false)

    function handleCycleStyle() {
        const crntStyle = mapStyles[styleIndex]
        setMapStyle(crntStyle)
        setStyleIndex((styleIndex === mapStyles.length - 1) ? 0 : styleIndex + 1)
    }

    function handleToggleEdit() {
        setEditMode(!editMode)

        // Turn off edit tools
        setAnnotateMode(false)
    }

    function handleToggleAnnotate() {
        setAnnotateMode(!annotateMode)
    }

    function onSaveAnnot(title: string, desc: string | undefined) {
    }

    function onCancelAnnot() {
        setAnnotModalVisible(false)
        setAnnotModalReadOnly(false)
    }

    function onMapClick(event: any) {
        if (!annotateMode || !editMode) return

        console.log("Recieved event object: ", event);
        const { geometry } = event;
        const [longitude, latitude] = geometry.coordinates;
        setSelectedCoords([longitude, latitude])
        setAnnotModalVisible(true)
    }

    function onAnnotClick(annot: CoffeeTree) {
        console.log("Received Annotation object: ", annot);

        setAnnotModalDetails(annot)
        setAnnotModalReadOnly(true)
        setAnnotModalVisible(true)
    }

    function handleSaveTree() {
    }

    function handleCancelAddTree() {
        setPendingCoords(null)
        setAddTreeSheetVisible(false)
    }

    return (
        <View style={container.parentView}>
            <ScreenHeader
                title="Farm Name Here" // TODO
                left="back"
                onLeftPress={() => navigation.goBack()}
            ></ScreenHeader>
            <Map
                mapStyle={mapStyle!}
                coffeePins={mapAnnotations}
                handleMapPress={onMapClick}
                handlePinPress={onAnnotClick}
            >
            </Map>

            <View style={container.menu}>
                <Pressable onPress={handleCycleStyle} style={container.styleButton}>
                    <Text style={container.styleButtonLabel}>{mapStyle.name ?? 'Switch Style'}</Text>
                </Pressable>
            </View>

            <AddTreeSheet
                visible={addTreeSheetVisible}
                coordinates={pendingCoords}
                onSave={handleSaveTree}
                onCancel={handleCancelAddTree}
            ></AddTreeSheet>

            <MapFabMenu
                onManualGeotag={() => null}
                onScanLeaf={() => null}
            ></MapFabMenu>
            <View>
                <FarmMapFooter
                    treeCount={100}//TODO Change this later on to the actual number
                    arabicaCount={50}
                    robustaCount={50}
                ></FarmMapFooter>
            </View>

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
})
