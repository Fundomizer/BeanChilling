import { Text, View, Button } from "react-native";
import MapComponent from "../components/MapComponent";
import { StyleSheet } from "react-native";
import { useRef, useState } from "react";
import { getMapStyles } from "../services/GISServices";
import { MapStyle } from "../types/GISTypes";

export default function MapScreen() {

    const mapStyles = useRef<MapStyle[]>(getMapStyles())
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles.current[0]);

    function changeStyle() {
        const styles = mapStyles.current
        if (styles.length === 0) {
            // TODO add a proper warning here later on
            console.log("No Map styles found");
            return
        };

        const crntStyle = styles[0]
        setMapStyle(crntStyle)
        styles.push(styles.shift()!);

        console.log("Current style: ", crntStyle);
        console.log("Current queue: ", styles);

    }

    return (
        <View style={flexPattern.flex1}>
            <MapComponent mapStyle={mapStyle!}></MapComponent>
            <View>
                <Button title="Switch Style" onPress={changeStyle}></Button>
            </View>
        </View>
    )
}

const flexPattern = StyleSheet.create({
    // Child patterns
    flex1: {
        flex: 1
    }
})
