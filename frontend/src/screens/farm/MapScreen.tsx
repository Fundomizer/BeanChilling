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
import { Annotation, MapStyle } from "../../types/gisTypes";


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
    const [mapAnnotations, setMapAnnotations] = useState<Annotation[]>(fetchMapAnnotations())
    const [annotModalVisible, setAnnotModalVisible] = useState<boolean>(false)
    const [annotModalDetails, setAnnotModalDetails] = useState<Annotation | undefined>(undefined);
    const [annotModalReadOnly, setAnnotModalReadOnly] = useState<boolean>(false)
    const [selectedCoords, setSelectedCoords] = useState<[number, number] | undefined | null>()

    // Manual geotagging flow
    const [geotagMode, setGeotagMode] = useState<boolean>(false)
    const [pendingCoords, setPendingCoords] = useState<[number, number] | null>(null)
    const [addTreeSheetVisible, setAddTreeSheetVisible] = useState<boolean>(false)

    /**
     * Cycle through available map styles sequentially.
     * Updates both the current style and the index tracker.
     */
    function handleCycleStyle() {
        const crntStyle = mapStyles[styleIndex]
        setMapStyle(crntStyle)
        setStyleIndex((styleIndex === mapStyles.length - 1) ? 0 : styleIndex + 1)
    }

    /**
     * Toggles edit mode on/off.
     * Resets annotate mode when edit mode is disabled.
     */
    function handleToggleEdit() {
        setEditMode(!editMode)

        // Turn off edit tools
        setAnnotateMode(false)
    }

    /**
     * Toggles annotation mode on/off.
     * Only active when edit mode is enabled.
     */
    function handleToggleAnnotate() {
        setAnnotateMode(!annotateMode)
    }

    /**
     * Saves a new annotation with title and description.
     * Adds it to local state and persists via GIS service.
     */
    function onSaveAnnot(title: string, desc: string | undefined) {
        if (!selectedCoords) return;

        const newAnnot: Annotation = {
            coordinates: selectedCoords,
            title: title,
            description: desc,
        }

        setMapAnnotations([...mapAnnotations, newAnnot])
        createMapAnnotation(newAnnot)
        setSelectedCoords(null)
        setAnnotModalVisible(false)
    }

    /**
     * Cancels the annotation modal without saving.
     */
    function onCancelAnnot() {
        setAnnotModalVisible(false)
        setAnnotModalReadOnly(false)
    }

    /**
     * Handles map click events while in annotate mode.
     * Captures coordinates and opens the annotation modal.
     */
    function onMapClick(event: any) {
        if (!annotateMode || !editMode) return

        console.log("Recieved event object: ", event);
        const { geometry } = event;
        const [longitude, latitude] = geometry.coordinates;
        setSelectedCoords([longitude, latitude])
        setAnnotModalVisible(true)
    }

    function onAnnotClick(annot: Annotation) {
        console.log("Received Annotation object: ", annot);

        setAnnotModalDetails(annot)
        setAnnotModalReadOnly(true)
        setAnnotModalVisible(true)
    }

    /**
         * Saves a new coffee tree annotation from the Add Coffee Tree sheet.
         */
    function handleSaveTree() {
    }

    /**
     * Cancels the Add Coffee Tree sheet without saving.
     */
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
                annotations={mapAnnotations}
                onMapPress={onMapClick}
                onAnnotPress={onAnnotClick}
            >
            </Map>

            <View style={container.menu}>
                <Pressable onPress={handleCycleStyle} style={container.styleButton}>
                    <Text style={container.styleButtonLabel}>{mapStyle.name ?? 'Switch Style'}</Text>
                </Pressable>
            </View>

            <AnnotationModal
                visible={annotModalVisible}
                pendingCoord={selectedCoords}
                onSave={onSaveAnnot}
                onCancel={onCancelAnnot}
                annotation={annotModalDetails}
                readOnly={annotModalReadOnly}
            ></AnnotationModal>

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
