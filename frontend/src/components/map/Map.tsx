import { Camera, MapView, MarkerView } from "@maplibre/maplibre-react-native";
import { Annotation, MapStyle } from "../../types/gisTypes";
import { View, Text, StyleSheet } from "react-native";
import AnnotationMarker from "./AnnotationMarker";
import { Dispatch, SetStateAction } from "react";

type MapComponentProps = {
    mapStyle: MapStyle,
    annotations?: Annotation[]
    onPress: (event: any) => void,
}

/**
 * Map
 * 
 * Wraps the MapLibre MapView with camera controls and annotation rendering.
 * Provides a reusable map component that accepts a style, annotations,
 * and an onPress handler for user interactions.
 * 
 * Props:
 * - mapStyle: MapStyle object containing the URL for the map tiles
 * - annotations: optional array of Annotation objects to render as markers
 * - onPress: callback fired when the user taps on the map
 * 
 */
export default function Map({ mapStyle, annotations, onPress }: MapComponentProps) {

    let xCoord = 120.599;
    let yCoord = 16.402;
    let zoomLvl = 17
    const crrntMapStyle = mapStyle;

    return (
        <MapView
            style={container.mapView}
            zoomEnabled={true}
            pitchEnabled={true}
            scrollEnabled={true}
            rotateEnabled={true}
            mapStyle={crrntMapStyle.URL}
            onPress={onPress}
            attributionEnabled={false}
        >
            <Camera
                centerCoordinate={[xCoord, yCoord]}
                zoomLevel={zoomLvl}
            ></Camera>

            {annotations && annotations.map((annot, index) => {
                return (
                    <AnnotationMarker plot={annot} key={index}></AnnotationMarker>
                )
            })}

        </MapView>
    )
}

const container = StyleSheet.create({
    mapView: {
        flex: 1,
    }
})