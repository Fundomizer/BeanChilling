import { Camera, MapView, type CameraRef, type MapViewRef } from "@maplibre/maplibre-react-native";
import { ReactNode, forwardRef, useCallback, useRef } from "react";
import { CoffeeTree, MapStyle } from "../../types/GISTypes";
import { mapViewStyles } from "../../styles/farm/mapViewStyle";
import TreeMarker from "./TreeMarker";
import { installMapLogging } from "../../services/gis/mapLogging";
import { PIN_HIT_RADIUS, metersBetween, nearestOnScreen } from "../../utils/pinHitTest";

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
    /**
     * When true, `centre`/`zoom` only seed the camera's starting position
     * and are never reasserted afterwards -- free pan/pinch gestures then
     * fully own the camera, the normal way a "let the user look around"
     * map should behave. Use the forwarded ref's imperative moveTo/zoomTo/
     * flyTo for any later deliberate jump (a search result, a zoom button).
     *
     * Without this, MapLibre treats `centre`/`zoom` as continuously
     * enforced: passing them as ordinary props is fine for a screen that
     * only ever moves the camera through this prop (MapScreen, jumping to
     * a tree from the list), but on a screen that also lets the user
     * freely pan/pinch (ChooseLocationScreen) it fights their gesture --
     * see the bug note in ChooseLocationScreen for the full story.
     */
    uncontrolledCamera?: boolean,
    /** False for a map that only shows a place: no pan, zoom, tilt or turn. */
    interactive?: boolean,
    /** roaster draws the redesign's numbered pins ("A1", "R3"). */
    markerVariant?: 'default' | 'roaster',
    /** The tree to ring as picked. */
    selectedTreeId?: CoffeeTree['id'] | null,
    /** Fires when the style or its tiles can't load, e.g. with no signal. */
    onLoadError?: () => void,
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
const Map = forwardRef<CameraRef, MapComponentProps>(function Map({
    mapStyle,
    coffeeMarkers,
    onMapPress,
    onPinPress,
    centre = DEFAULT_CENTRE,
    zoom = MIN_ZOOM,
    minZoom = MIN_ZOOM,
    showCompass = false,
    onRegionChange,
    uncontrolledCamera = false,
    interactive = true,
    markerVariant = 'default',
    selectedTreeId = null,
    onLoadError,
    children,
}, cameraRef) {

    const mapRef = useRef<MapViewRef>(null)

    /**
     * Pin taps are worked out from the map's own tap, not a press handler on
     * each pin. On Android the map claims the touch as soon as the finger
     * moves at all (MLRNMapView.onTouchEvent), which cancelled a pin's press
     * on most real taps -- only a perfectly still one got through. Giving the
     * pin its own press again hides every tap on it from the map, and a quick
     * double tap is the map's zoom, which it reports no tap for.
     */
    async function treeAt(feature: GeoJSON.Feature): Promise<CoffeeTree | null> {
        const map = mapRef.current
        if (!map || !coffeeMarkers?.length || feature.geometry.type !== 'Point') return null
        const tap = feature.geometry.coordinates as [number, number]
        try {
            // Screen points from getPointInView are in dp, like PIN_HIT_RADIUS
            const [x, y] = await map.getPointInView(tap)
            const edge = await map.getCoordinateFromView([x + PIN_HIT_RADIUS, y])
            // Only trees near the tap are measured on screen; the margin covers a
            // tilted map, where a dp spans more ground towards the horizon
            const reach = metersBetween(tap, [edge[0], edge[1]]) * 3
            const nearby = coffeeMarkers.filter((tree) => metersBetween(tap, tree.coordinates) <= reach)
            const onScreen = await Promise.all(nearby.map(async (tree) => ({
                item: tree,
                point: await map.getPointInView(tree.coordinates),
            })))
            return nearestOnScreen(onScreen, [x, y], PIN_HIT_RADIUS)
        } catch {
            return null
        }
    }

    // Stable for the memoised pins, always calling the latest onPinPress
    const pinPressRef = useRef(onPinPress)
    pinPressRef.current = onPinPress
    const pressPin = useCallback((tree: CoffeeTree) => pinPressRef.current?.(tree), [])

    async function handlePress(feature: GeoJSON.Feature) {
        const tree = onPinPress ? await treeAt(feature) : null
        if (tree) onPinPress?.(tree)
        else onMapPress?.(feature)
    }

    function handleRegionDidChange(feature: any) {
        const { geometry, properties } = feature
        onRegionChange?.([geometry.coordinates[0], geometry.coordinates[1]], properties.zoomLevel)
    }

    // See uncontrolledCamera's own doc above. The seed is captured once and
    // kept as the same object: the Camera is memoised, so stable props mean
    // it never re-renders after mount. That matters because MapLibre keeps
    // the last imperative move (a zoom button, a search jump) as a native
    // prop, and a Camera re-render re-sends it -- which is what snapped the
    // map back to the last commanded zoom/position whenever a tap re-rendered
    // the screen.
    const initialSettings = useRef({ centerCoordinate: centre, zoomLevel: zoom }).current
    const cameraPositionProps = uncontrolledCamera
        ? { defaultSettings: initialSettings }
        : { centerCoordinate: centre, zoomLevel: zoom }

    return (
        <MapView
            ref={mapRef}
            style={mapViewStyles.mapView}
            zoomEnabled={interactive}
            pitchEnabled={interactive}
            scrollEnabled={interactive}
            rotateEnabled={interactive}
            mapStyle={mapStyle.URL}
            onPress={handlePress}
            attributionEnabled={false}
            logoEnabled={false}
            compassEnabled={showCompass}
            compassViewPosition={COMPASS_TOP_RIGHT}
            compassViewMargins={COMPASS_MARGINS}
            onRegionDidChange={onRegionChange && handleRegionDidChange}
            onDidFailLoadingMap={onLoadError}
        >
            <Camera
                ref={cameraRef}
                {...cameraPositionProps}
                minZoomLevel={minZoom}
                maxZoomLevel={MAX_ZOOM}
            ></Camera>

            {coffeeMarkers && coffeeMarkers.map((tree) => {

                return (
                    <TreeMarker
                        key={tree.id}
                        coffeeTree={tree}
                        variant={markerVariant}
                        selected={tree.id === selectedTreeId}
                        onPress={onPinPress ? pressPin : undefined}
                    ></TreeMarker>
                )
            })}

            {children}

        </MapView>
    )
})

export default Map