import { Camera, MapView } from "@maplibre/maplibre-react-native";
import { StyleSheet } from "react-native";
import { CoffeeTree, MapStyle } from "../../types/gisTypes";
import TreeMarker from "./TreeMarker";

type MapComponentProps = {
    mapStyle: MapStyle,
    coffeePins?: CoffeeTree[]
    handleMapPress?: (event: any) => void,
    handlePinPress: (tree: CoffeeTree) => void;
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
 * - coffeePins: Array of Annotation objects to render as markers or pins on the map
 * - handleMapPress: callback fired when the user taps on the map
 * - handlePinPress: Callback fired when the user taps on a pin
 */
export default function Map({ mapStyle, coffeePins: treePins, handleMapPress, handlePinPress }: MapComponentProps) {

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
            onPress={handleMapPress}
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

            {treePins && treePins.map((tree) => {
                return (
                    <TreeMarker
                        key={tree.id}
                        coffeeTree={tree}
                        onPress={() => handlePinPress(tree)}
                    ></TreeMarker>
                )
            })}

        </MapView>
    )
}

const container = StyleSheet.create({
    mapView: {
        flex: 1,
        overflow: 'hidden'
    }
})