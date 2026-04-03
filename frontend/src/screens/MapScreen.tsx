import { Text, View, Button } from "react-native";
import Map from "../components/map/Map";
import { StyleSheet } from "react-native";
import { useRef, useState } from "react";
import { createMapAnnotation, getMapAnnotation, getMapStyles } from "../services/gis";
import { Annotation, MapStyle } from "../types/gisTypes";
import { SPACING } from "../styles/theme";
import EditBar from "../components/map/EditBar";
import { AnnotationModal } from "../components/map/AnnotationModal";

export default function MapScreen() {

    const mapStyles = getMapStyles()
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles[0]);
    const [styleIndex, setStyleIndex] = useState<number>(1)
    // Editing
    const [editMode, setEditMode] = useState<boolean>(false)
    const [annotateMode, setAnnotateMode] = useState<boolean>(false)
    const [mapAnnotations, setMapAnnotations] = useState<Annotation[]>(getMapAnnotation())
    const [annotModalVisible, setAnnotModalVisible] = useState<boolean>(false)
    const [selectedCoords, setSelectedCoords] = useState<[number, number] | undefined | null>()

    /**
     * Sequentially swaps between the styles. Will go from first to last and back to the first style.
     */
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

    function onSaveAnnot(title: string, desc: string) {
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

    function onCancelAnnot() {
        setAnnotModalVisible(false)
    }

    function onMapClick(event: any) {
        if (!annotateMode || !editMode) return

        console.log("Recieved event object: ", event);
        const { geometry } = event;
        const [longitude, latitude] = geometry.coordinates;
        setSelectedCoords([longitude, latitude])
        setAnnotModalVisible(true)
    }

    return (
        <View style={container.parentView}>
            <Map
                mapStyle={mapStyle!}
                annotations={mapAnnotations}
                onPress={onMapClick}
            >
            </Map>

            {/* Tool bar */}
            <View style={container.menu}>
                <Button title="Toggle edit mode" onPress={handleToggleEdit}></Button>
                <Button title="Switch Style" onPress={handleCycleStyle}></Button>
            </View>

            {/* */}
            <AnnotationModal
                show={annotModalVisible}
                pendingCoord={selectedCoords}
                onSave={onSaveAnnot}
                onCancel={onCancelAnnot}
            ></AnnotationModal>

            {/* Edit bar */}
            <View style={container.editbar}>
                {editMode && <EditBar onToggleAnnotate={handleToggleAnnotate}></EditBar>}
            </View>
        </View>
    )
}

const container = StyleSheet.create({
    parentView: {
        flex: 1,
    },
    menu: {
        display: "flex",
        flexDirection: "row",
        gap: SPACING.container.elementSpacing,
        position: "absolute",
        top: 40,
        right: 20,
    },
    editbar: {
        position: "absolute",
        bottom: 10,
        height: 50
    }
})
