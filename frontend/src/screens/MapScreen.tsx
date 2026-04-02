import { Text, View, Button } from "react-native";
import Map from "../components/map/Map";
import { StyleSheet } from "react-native";
import { useRef, useState } from "react";
import { getMapAnnotation, getMapStyles } from "../services/GISServices";
import { Annotation, MapStyle } from "../types/GISTypes";
import { SPACING } from "../styles/theme";
import EditBar from "../components/map/EditBar";

export default function MapScreen() {

    const mapStyles = getMapStyles()
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles[0]);
    const [mapStyleIndex, setMapStyleIndex] = useState<number>(1)
    // Editing
    const [editMode, setEditMode] = useState<boolean>(false)
    const [annotateMode, setAnnotateMode] = useState<boolean>(false)
    const [mapAnnotations, setMapAnnotations] = useState<Annotation[]>(getMapAnnotation())
    const [annotModalVisible, setAnnotModalVisible] = useState(false)
    const [pendingCoord, setPendingCoord] = useState(0)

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
    }

    function handleToggleAnnotate() {
        setAnnotateMode(!annotateMode)
    }

    return (
        <View style={container.parentView}>
            <Map
                mapStyle={mapStyle!}
                annotations={mapAnnotations}
            >
            </Map>

            {/* Tool bar */}
            <View style={container.menu}>
                <Button title="Toggle edit mode" onPress={handleToggleEdit}></Button>
                <Button title="Switch Style" onPress={handleChangeStyle}></Button>
            </View>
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
