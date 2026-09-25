import { Camera, MapView } from "@maplibre/maplibre-react-native";
import { ReactNode } from "react";
import { CoffeeTree, MapStyle } from "../../types/GISTypes";
import { mapViewStyles } from "../../styles/farm/mapViewStyle";
import TreeMarker from "./TreeMarker";
import { installMapLogging } from "../../services/gis/mapLogging";

// Once, before any map loads: keeps MapLibre's harmless noise out of LogBox
installMapLogging();

type MapComponentProps = {
    mapStyle: MapStyle,
    coffeeMarkers?: CoffeeTree[]
    onMapPress?: (event: any) => void,
    onPinPress?: (tree: CoffeeTree) => void;
    centre?: [number, number],
    zoom?: number,
    /** How far out this screen allows zooming, when the tree map's floor is too close. */
    minZoom?: number,
    showCompass?: boolean,
    /** Fires after a pan or a pinch settles, with where the map ended up. */
    onRegionChange?: (centre: [number, number], zoom: number) => void,
    children?: ReactNode,
}

// MapLibre zoom levels
export const MIN_ZOOM = 16
export const MAX_ZOOM = 24

// TODO temporary fix - a farm's own coordinates should drive this
const DEFAULT_CENTRE: [number, number] = [120.599, 16.402]

// MapLibre numbers the corners 0: TopLeft, 1: TopRight, 2: BottomLeft, 3: BottomRight
const COMPASS_TOP_RIGHT = 1
const COMPASS_MARGINS = { x: 16, y: 90 }

/** 
 * Wraps the MapLibre MapView with camera controls and annotation rendering.
 * Provides a reusable map component that accepts a style, annotations,
 * and an onMapPress handler for user interactions.
 * 
 * Props:
 * - mapStyle: MapStyle object containing the URL for the map tiles
 * - coffeePins: Array of Annotation objects to render as markers or pins on the map
 * - onMapPress: callback fired when the user taps on the map
 * - onPinPress: Callback fired when the user taps on a pin
 * - centre: where the camera opens, for a screen that knows better than the default
 * - zoom: the camera's zoom level, for a screen with its own zoom controls
 * - minZoom: a lower zoom floor than the tree map needs
 * - showCompass: MapLibre's own north indicator, drawn top right
 * - onRegionChange: where the map ended up after the user moved it
 * - children: extra annotations the calling screen draws itself
 */
export default function Map({
    mapStyle,
    coffeeMarkers,
    onMapPress,
    onPinPress,
    centre = DEFAULT_CENTRE,
    zoom = MIN_ZOOM,
    minZoom = MIN_ZOOM,
    showCompass = false,
    onRegionChange,
    children,
}: MapComponentProps) {

    function handleRegionDidChange(feature: any) {
        const { geometry, properties } = feature
        onRegionChange?.([geometry.coordinates[0], geometry.coordinates[1]], properties.zoomLevel)
    }

    return (
        <MapView
            style={mapViewStyles.mapView}
            zoomEnabled={true}
            pitchEnabled={true}
            scrollEnabled={true}
            rotateEnabled={true}
            mapStyle={mapStyle.URL}
            onPress={onMapPress}
            attributionEnabled={false}
            logoEnabled={false}
            compassEnabled={showCompass}
            compassViewPosition={COMPASS_TOP_RIGHT}
            compassViewMargins={COMPASS_MARGINS}
            onRegionDidChange={onRegionChange && handleRegionDidChange}
        >
            <Camera
                centerCoordinate={centre}
                zoomLevel={zoom}
                minZoomLevel={minZoom}
                maxZoomLevel={MAX_ZOOM}
            ></Camera>

            {coffeeMarkers && coffeeMarkers.map((tree) => {
                
                return (
                    <TreeMarker
                        key={tree.id}
                        coffeeTree={tree}
                        onPress={() => onPinPress?.(tree)}
                    ></TreeMarker>
                )
            })}

            {children}

        </MapView>
    )
}