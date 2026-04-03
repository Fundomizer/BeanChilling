import { Text, View, Button } from "react-native";
import Map from "../components/map/Map";
import { StyleSheet } from "react-native";
import { useRef, useState } from "react";
import { createMapAnnotation, getMapAnnotation, getMapStyles } from "../services/GISServices";
import { Annotation, MapStyle } from "../types/GISTypes";
import { SPACING } from "../styles/theme";
import EditBar from "../components/map/EditBar";
import { AnnotationModal } from "../components/map/AnnotationModal";

export default function MapScreen() {

    const mapStyles = getMapStyles()
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles[0]);
    const [mapStyleIndex, setMapStyleIndex] = useState<number>(1)
    // Editing
    const [editMode, setEditMode] = useState<boolean>(false)
    const [annotateMode, setAnnotateMode] = useState<boolean>(false)
    const [mapAnnotations, setMapAnnotations] = useState<Annotation[]>(getMapAnnotation())
    const [annotModalVisible, setAnnotModalVisible] = useState<boolean>(false)
    const [pendingCoord, setPendingCoord] = useState<[number, number] | undefined | null>()

    /**
     * Sequentially swaps between the styles. Will go from first to last and back to the first style.
     */
    function handleChangeStyle() {
        const crntStyle = mapStyles[mapStyleIndex]
        setMapStyle(crntStyle)
        setMapStyleIndex((mapStyleIndex === mapStyles.length - 1) ? 0 : mapStyleIndex + 1)
    }

    function handleToggleEdit() {
        setEditMode(!editMode)

        // Turn off edit tools
        setAnnotateMode(false)
    }

    function handleToggleAnnotate() {
        setAnnotateMode(!annotateMode)
    }

    function handleSaveAnnotation(title: string, desc: string) {
        if (!pendingCoord) return;

        const newAnnot: Annotation = {
            coordinates: pendingCoord,
            title: title,
            description: desc,
        }

        setMapAnnotations([...mapAnnotations, newAnnot])
        createMapAnnotation(newAnnot)
        setPendingCoord(null)
        setAnnotModalVisible(false)
    }

    function handleCancelAnnotation() {
        setAnnotModalVisible(false)
    }

    function handleMapClick(event: any) {
        if (!annotateMode || !editMode) return

        console.log("Recieved event object: ", event);
        const { geometry } = event;
        const [longitude, latitude] = geometry.coordinates;
        setPendingCoord([longitude, latitude])
        setAnnotModalVisible(true)
    }

    return (
        <View style={container.parentView}>
            <Map
                mapStyle={mapStyle!}
                annotations={mapAnnotations}
                onPress={handleMapClick}
            >
            </Map>

            {/* Tool bar */}
            <View style={container.menu}>
                <Button title="Toggle edit mode" onPress={handleToggleEdit}></Button>
                <Button title="Switch Style" onPress={handleChangeStyle}></Button>
            </View>

            {/* */}
            <AnnotationModal
                show={annotModalVisible}
                pendingCoord={pendingCoord}
                onSave={handleSaveAnnotation}
                onCancel={handleCancelAnnotation}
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
