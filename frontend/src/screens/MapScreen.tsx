import { Text, View, Button } from "react-native";
import MapComponent from "../components/MapComponent";
import { StyleSheet } from "react-native";
import { useRef, useState } from "react";
import { getMapStyles } from "../services/GISServices";
import { MapStyle } from "../types/GISTypes";

export default function MapScreen() {

    const mapStyles = getMapStyles()
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles[0]);
    const [mapStyleIndex, setMapStyleIndex] = useState(1)

    function changeStyle() {
        const crntStyle = mapStyles[mapStyleIndex]
        setMapStyle(crntStyle)
        setMapStyleIndex((mapStyleIndex === mapStyles.length - 1) ? 0 : mapStyleIndex + 1)
    }

    return (
        <View style={container.parentView}>
            <MapComponent mapStyle={mapStyle!}></MapComponent>
            <View style={container.switchStyleView}>
                <Button title="Switch Style" onPress={changeStyle}></Button>
            </View>
        </View>
    )
}

const container = StyleSheet.create({
    parentView: {
        flex: 1,
    },
    switchStyleView: {
        position: "absolute",
        top: 40,
        right: 20,
    }
})
