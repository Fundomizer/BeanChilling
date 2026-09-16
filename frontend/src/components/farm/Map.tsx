import { Camera, MapView } from "@maplibre/maplibre-react-native";
import { CoffeeTree, MapStyle } from "../../types/GISTypes";
import { mapViewStyles } from "../../styles/farm/mapViewStyle";
import TreeMarker from "./TreeMarker";

type MapComponentProps = {
    mapStyle: MapStyle,
    coffeePins?: CoffeeTree[]
    handleMapPress?: (event: any) => void,
    handlePinPress: (tree: CoffeeTree) => void;
}

// MapLibre zoom levels, not SPACING - hoisted here so the 16 and 24 below
// read as camera bounds and don't get mistaken for spacing tokens.
const minZoomLvl = 16
const maxZoomLevel = 24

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

    // Centre on the farm's first pin. The bounds used to be fixed to one farm's
    // corner of Baguio, which opened an empty locked viewport for every other
    // farm; deriving the centre from the pins keeps every farm reachable.
    const centre = treePins?.[0]?.coordinates

    return (
        <MapView
            style={mapViewStyles.mapView}
            zoomEnabled={true}
            pitchEnabled={true}
            scrollEnabled={true}
            rotateEnabled={true}
            mapStyle={mapStyle.URL}
            onPress={handleMapPress}
            attributionEnabled={false}
        >
            <Camera
                centerCoordinate={centre}
                zoomLevel={minZoomLvl}
                minZoomLevel={minZoomLvl}
                maxZoomLevel={maxZoomLevel}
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