import { Camera, MapView, MarkerView } from "@maplibre/maplibre-react-native";
import { Annotation, MapStyle } from "../../types/gisTypes";
import { View, Text, StyleSheet } from "react-native";
import AnnotationMarker from "./AnnotationMarker";
import { Dispatch, SetStateAction } from "react";

type MapComponentProps = {
    mapStyle: MapStyle,
    annotations?: Annotation[]
    onMapPress: (event: any) => void,
    onAnnotPress: (annot: Annotation) => void;
}

/**
 * Map
 * 
 * Wraps the MapLibre MapView with camera controls and annotation rendering.
 * Provides a reusable map component that accepts a style, annotations,
 * and an onMapPress handler for user interactions.
 * 
 * Props:
 * - mapStyle: MapStyle object containing the URL for the map tiles
 * - annotations: optional array of Annotation objects to render as markers
 * - onMapPress: callback fired when the user taps on the map
 * 
 */
export default function Map({ mapStyle, annotations, onMapPress, onAnnotPress }: MapComponentProps) {

    // TODO Clean upt he coordinates here later on
    // Variables and values here are currently magic numbers (no semantics)
    let xCoord = 120.599;
    let yCoord = 16.402;
    let minZoomLvl = 16
    let maxZoomLevel = 24
    let neBound = [120.59693696215652, 16.405750579469807]
    let swBound = [120.60391647696633, 16.398108748899062]
    const crrntMapStyle = mapStyle;

    return (
        <MapView
            style={container.mapView}
            zoomEnabled={true}
            pitchEnabled={true}
            scrollEnabled={true}
            rotateEnabled={true}
            mapStyle={crrntMapStyle.URL}
            onPress={onMapPress}
            attributionEnabled={false}
        >
            <Camera
                // centerCoordinate={[xCoord, yCoord]}
                zoomLevel={minZoomLvl}
                minZoomLevel={minZoomLvl}
                maxZoomLevel={maxZoomLevel}
                maxBounds={{
                    ne: neBound,
                    sw: swBound,
                }}
            ></Camera>

            {annotations && annotations.map((annot, index) => {
                return (
                    <AnnotationMarker
                        annot={annot}
                        key={index}
                        onPress={onAnnotPress}
                    ></AnnotationMarker>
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