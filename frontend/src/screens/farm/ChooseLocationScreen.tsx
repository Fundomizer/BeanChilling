import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, Text, View } from "react-native";
import type { CameraRef, CameraStop } from "@maplibre/maplibre-react-native";
import GetLocation from "react-native-get-location";
import ActionButton from "../../components/common/ActionButton";
import ScreenHeader from "../../components/common/ScreenHeader";
import AppTextInput from "../../components/wrappers/AppTextInput";
import LocationMarker from "../../components/farm/LocationMarker";
import Map, { MAX_ZOOM, MIN_ZOOM } from "../../components/farm/Map";
import { getCoffeeMarkers } from "../../services/gis/getCoffeeMarkers";
import { useMapStyle } from "../../hooks/useMapStyle";
import { useResource } from "../../hooks/useResource";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { CoffeeTree } from "../../types/GISTypes";
import { Place, searchPlaces } from "../../services/gis/geocoding";
import { chooseLocationStyles, SCALE_BAR_MAX_WIDTH } from "../../styles/farm/chooseLocationStyle";
import { COLORS } from "../../styles/theme";
import { RootStackParams } from "../../types/navigationTypes";
import { formatCoordinates } from "../../utils/coordinatesFormatter";
import { scaleBarFor } from "../../utils/mapScale";

const CONTROL_GLYPH_SIZE = 20
const ZOOM_STEP = 1

/**
 * Farms sit where OpenStreetMap has little to draw - the base map renders as
 * bare land out there - so the picker opens on imagery the farmer can
 * actually recognise their plot in.
 */
const OPENING_STYLE = 'Satellite Map'

// Far enough out to see a whole municipality, so a search result is useful,
// and to let the user zoom back out after a search puts them somewhere wrong
const PICKER_MIN_ZOOM = 11
const TOWN_ZOOM = 14

const SEARCH_PLACEHOLDER = 'Search for a town or barangay'
const NO_RESULTS = 'No places found'

const PLACE_PROMPT = 'Tap the map to place your pin.'
const PLACED_PROMPT = 'Pin placed. Move it or confirm below.'
const LOCATING_PROMPT = 'Finding your current location…'

// A live fix can take a while, especially a cold first one -- same as every
// other GetLocation call in the app (AddTreeSheet, FarmFormScreen). This one
// runs in the background on open; the map is already usable while it waits.
const LOCATION_TIMEOUT_MS = 60000

const CAMERA_MOVE_MS = 300

type ChooseLocationRoute = RouteProp<RootStackParams, 'ChooseLocation'>;
type ChooseLocationNav = StackNavigationProp<RootStackParams, 'ChooseLocation'>;

/**
 * Sets a farm's location by tapping the map, then hands the point back to the
 * form that opened it.
 */
export default function ChooseLocationScreen() {
    // Cancel and Confirm Location sit above the phone's navigation bar
    const bottomSpace = useBottomSafeSpace()
    

    const navigation = useNavigation<ChooseLocationNav>()
    const { farmId, coordinates, returnTo = 'FarmForm' } = useRoute<ChooseLocationRoute>().params

    const { mapStyle, cycleStyle } = useMapStyle(OPENING_STYLE)

    const [picked, setPicked] = useState<[number, number] | null>(coordinates ?? null)
    // Seeds the camera's starting position/zoom only (Map's uncontrolledCamera
    // below) -- never touched again after mount. An earlier version kept
    // these as live state re-passed to the Camera as controlled props on
    // every render, which meant free pan/pinch gestures were fighting a
    // continuously-reasserted centre and zoom: MapLibre treats a controlled
    // centerCoordinate/zoomLevel as "the camera must always be here," so any
    // unrelated re-render (even one that didn't touch either value) could
    // still re-send the stale original position over whatever the user had
    // just panned or pinched to. uncontrolledCamera avoids the whole
    // category instead of chasing each render that could trigger it -- a
    // deliberate jump (the +/- buttons, picking a search result) now moves
    // the camera through cameraRef's imperative API instead.
    const [zoom] = useState<number>(MIN_ZOOM)
    const [cameraTarget, setCameraTarget] = useState<[number, number] | undefined>(coordinates)
    const cameraRef = useRef<CameraRef>(null)

    const [query, setQuery] = useState<string>('')
    const [results, setResults] = useState<Place[]>([])
    const [searched, setSearched] = useState<boolean>(false)
    const [visibleCentre, setVisibleCentre] = useState<[number, number] | null>(coordinates ?? null)
    // Where the map actually settled after a free pan/pinch -- display only
    // (the scale bar). Kept apart from `zoom` for the same reason
    // visibleCentre is kept apart from cameraTarget: feeding it back into the
    // Camera's controlled prop is what caused the map to snap back mid-pan.
    const [visibleZoom, setVisibleZoom] = useState<number>(MIN_ZOOM)
    // The picker always opens on the phone's current position (per the
    // user, 2026-09-29) -- even editing a farm that already has a saved
    // location elsewhere, on the assumption a farmer picking a location is
    // usually standing on the plot. The map isn't mounted until this
    // settles, so the fix becomes the camera's starting position directly
    // -- no camera command, which MapLibre would otherwise keep around and
    // re-apply later.
    const [locatingCurrent, setLocatingCurrent] = useState(true)

    useEffect(() => {
        let cancelled = false

        GetLocation.getCurrentPosition({ enableHighAccuracy: true, timeout: LOCATION_TIMEOUT_MS })
            .then((location) => {
                if (cancelled) return
                const here: [number, number] = [location.longitude, location.latitude]
                setPicked(here)
                setVisibleCentre(here)
                setCameraTarget(here)
            })
            // No live fix -- leave whatever the screen already opened with
            // (the farm's saved location, or the map's own fallback centre)
            .catch(() => {})
            .finally(() => { if (!cancelled) setLocatingCurrent(false) })

        return () => { cancelled = true }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // The farm's existing trees, so the pin can be placed in relation to them.
    // A farm being added has no id yet, and so no trees to ask the server for.
    const loadTreeMarkers = useCallback(
        (signal?: AbortSignal) => (farmId ? getCoffeeMarkers(farmId, signal) : Promise.resolve([] as CoffeeTree[])),
        [farmId],
    )
    const { data: treeMarkers } = useResource<CoffeeTree[]>(
        loadTreeMarkers,
        "Couldn't load this farm's trees",
    )

    const scaleBar = scaleBarFor(visibleCentre?.[1] ?? 0, visibleZoom, SCALE_BAR_MAX_WIDTH)

    /**
     * A deliberate camera move (zoom button, search result). MapLibre's
     * Android camera keeps the last move it was given and re-runs it whenever
     * that native prop is re-sent -- which is what kept snapping the map back
     * to the last zoom/position after the user pinched and tapped. Once the
     * move has played, it's replaced with an empty one, which re-runs as
     * "stay where you are".
     */
    function moveCamera(stop: CameraStop) {
        cameraRef.current?.setCamera({ ...stop, animationMode: 'easeTo', animationDuration: CAMERA_MOVE_MS })
        setTimeout(() => cameraRef.current?.setCamera({}), CAMERA_MOVE_MS + 50)
    }

    function handleZoom(step: number) {
        // Steps from wherever the user actually is (visibleZoom, kept live by
        // free pinch-zooming), not a stale controlled value.
        moveCamera({ zoomLevel: Math.min(MAX_ZOOM, Math.max(PICKER_MIN_ZOOM, visibleZoom + step)) })
    }

    async function handleSearch() {
        if (!query.trim()) return

        try {
            setResults(await searchPlaces(query))
        } catch {
            setResults([])
        }

        setSearched(true)
    }

    /**
     * Jumps the map to the chosen place and drops the pin there to start with.
     * Searching picks the general area; the pin is then the user's to move onto
     * their actual plot. Leaving the old pin behind would strand it off screen,
     * where Confirm would save a point they cannot see.
     */
    function handleSelectPlace(place: Place) {
        setPicked(place.coordinates)
        moveCamera({ centerCoordinate: place.coordinates, zoomLevel: TOWN_ZOOM })
        setQuery(place.name)
        setResults([])
        setSearched(false)
        Keyboard.dismiss()
    }

    function handleMapPress(event: any) {
        setSearched(false)

        const { geometry } = event
        setPicked([geometry.coordinates[0], geometry.coordinates[1]])
    }

    function handleRegionChange(movedTo: [number, number], settledZoom: number) {
        setVisibleCentre(movedTo)
        setVisibleZoom(settledZoom)
    }

    function handleConfirm() {
        if (!picked) return

        // popTo returns to the form already on the stack, and merge leaves the
        // fields the user filled in untouched
        if (returnTo === 'FarmSetup') {
            navigation.popTo('FarmSetup', { pickedCoordinates: picked } as never, { merge: true })
            return
        }
        if (returnTo === 'TreeForm') {
            // Moving a tree's pin from Edit tree: the form keeps the tree it has
            // merge keeps the tree the form already holds; only the point is new
            navigation.popTo('TreeForm', { pickedCoordinates: picked } as never, { merge: true })
            return
        }
        navigation.popTo('FarmForm', { farmId, pickedCoordinates: picked }, { merge: true })
    }

    return (
        <View style={chooseLocationStyles.parentView}>

            <ScreenHeader
                title="Pick location"
                left="back"
                variant="appBar"
                onLeftPress={() => navigation.goBack()}
            />

            <View style={chooseLocationStyles.banner}>
                <MaterialDesignIcons
                    name="map-marker-outline"
                    size={CONTROL_GLYPH_SIZE}
                    color={COLORS.rdText}
                />
                <Text style={chooseLocationStyles.bannerText}>
                    {picked ? PLACED_PROMPT : PLACE_PROMPT}
                </Text>
            </View>

            <View style={chooseLocationStyles.searchRow}>
                <AppTextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder={SEARCH_PLACEHOLDER}
                    mode="flat"
                    returnKeyType="search"
                    onSubmitEditing={handleSearch}
                />
            </View>

            <View style={chooseLocationStyles.mapArea}>
                {!locatingCurrent && <Map
                    ref={cameraRef}
                    mapStyle={mapStyle}
                    coffeeMarkers={treeMarkers ?? []}
                    centre={cameraTarget}
                    zoom={zoom}
                    uncontrolledCamera
                    minZoom={PICKER_MIN_ZOOM}
                    showCompass
                    onMapPress={handleMapPress}
                    onRegionChange={handleRegionChange}
                >
                    {picked && <LocationMarker coordinate={picked} />}
                </Map>}

                {searched &&
                    <View style={chooseLocationStyles.results}>
                        {results.length ?
                            results.map((place) => (
                                <Pressable
                                    key={place.id}
                                    style={chooseLocationStyles.resultRow}
                                    onPress={() => handleSelectPlace(place)}
                                    accessibilityRole="button"
                                    accessibilityLabel={place.name}
                                >
                                    <Text style={chooseLocationStyles.resultName}>{place.name}</Text>
                                </Pressable>
                            ))
                            :
                            <Text style={chooseLocationStyles.resultEmpty}>{NO_RESULTS}</Text>
                        }
                    </View>
                }

                <View style={chooseLocationStyles.readingChip}>
                    <Text style={chooseLocationStyles.readingChipLabel}>
                        {formatCoordinates(visibleCentre)}
                    </Text>
                </View>

                {/* Named for TalkBack and 48dp to the finger (QA C-list: "Pick location
                    controls 38dp, unlabelled"). */}
                <Pressable style={chooseLocationStyles.styleChip} onPress={cycleStyle} accessibilityRole="button" accessibilityLabel={`Map style: ${mapStyle.name}. Change`} hitSlop={6}>
                    <MaterialDesignIcons
                        name="layers-outline"
                        size={CONTROL_GLYPH_SIZE}
                        color={COLORS.rdOnPrimaryContainer}
                    />
                    <Text style={chooseLocationStyles.styleChipLabel}>
                        {mapStyle.name}
                    </Text>
                </Pressable>

                <View style={chooseLocationStyles.zoomColumn}>
                    <Pressable
                        style={chooseLocationStyles.zoomButton}
                        onPress={() => handleZoom(ZOOM_STEP)}
                        accessibilityRole="button"
                        accessibilityLabel="Zoom in"
                        hitSlop={5}
                    >
                        <MaterialDesignIcons
                            name="plus"
                            size={CONTROL_GLYPH_SIZE}
                            color={COLORS.rdText}
                        />
                    </Pressable>

                    <Pressable
                        style={chooseLocationStyles.zoomButton}
                        onPress={() => handleZoom(-ZOOM_STEP)}
                        accessibilityRole="button"
                        accessibilityLabel="Zoom out"
                        hitSlop={5}
                    >
                        <MaterialDesignIcons
                            name="minus"
                            size={CONTROL_GLYPH_SIZE}
                            color={COLORS.rdText}
                        />
                    </Pressable>
                </View>

                <View style={chooseLocationStyles.scaleBar}>
                    <View style={[chooseLocationStyles.scaleBarRule, { width: scaleBar.width }]} />
                    <Text style={chooseLocationStyles.scaleBarLabel}>{scaleBar.label}</Text>
                </View>

                {/* Covers the farm's old location (or the map's fallback centre)
                    while the real fix is still in flight, rather than showing it
                    and then jumping -- the camera is already at the right place
                    by the time this lifts. */}
                {locatingCurrent && (
                    <View style={chooseLocationStyles.locatingOverlay}>
                        <ActivityIndicator size="large" color={COLORS.onTabBar} />
                        <Text style={chooseLocationStyles.locatingOverlayText}>{LOCATING_PROMPT}</Text>
                    </View>
                )}
            </View>

            <View style={[chooseLocationStyles.panel, { paddingBottom: chooseLocationStyles.panel.paddingBottom + bottomSpace }]}>
                <Text style={chooseLocationStyles.panelReading}>
                    {formatCoordinates(picked)}
                </Text>

                <View style={chooseLocationStyles.panelActions}>
                    <View style={chooseLocationStyles.cancelAction}>
                        <ActionButton
                            label="Cancel"
                            tone="brandOutline"
                            shape="pill"
                            height={56}
                            onPress={() => navigation.goBack()}
                        />
                    </View>

                    <View style={chooseLocationStyles.confirmAction}>
                        <ActionButton
                            label="Confirm location"
                            tone="brand"
                            shape="pill"
                            height={56}
                            onPress={handleConfirm}
                            disabled={!picked}
                        />
                    </View>
                </View>
            </View>

        </View>
    )
}
