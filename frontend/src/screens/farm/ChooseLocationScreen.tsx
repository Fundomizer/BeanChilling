import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useCallback, useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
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
    const { farmId, coordinates } = useRoute<ChooseLocationRoute>().params

    const { mapStyle, cycleStyle } = useMapStyle(OPENING_STYLE)

    const [picked, setPicked] = useState<[number, number] | null>(coordinates ?? null)
    const [zoom, setZoom] = useState<number>(MIN_ZOOM)
    const [cameraTarget, setCameraTarget] = useState<[number, number] | undefined>(coordinates)

    const [query, setQuery] = useState<string>('')
    const [results, setResults] = useState<Place[]>([])
    const [searched, setSearched] = useState<boolean>(false)
    const [visibleCentre, setVisibleCentre] = useState<[number, number] | null>(coordinates ?? null)

    // The farm's existing trees, so the pin can be placed in relation to them.
    // A farm being added has no id yet, and so no trees to ask the server for.
    const loadTreeMarkers = useCallback(
        (signal?: AbortSignal) => (farmId ? getCoffeeMarkers(farmId, signal) : Promise.resolve([] as CoffeeTree[])),
        [farmId],
    )
    const { data: treeMarkers } = useResource<CoffeeTree[]>(
        loadTreeMarkers,
        "Could not load this farm's trees",
    )

    const scaleBar = scaleBarFor(visibleCentre?.[1] ?? 0, zoom, SCALE_BAR_MAX_WIDTH)

    function handleZoom(step: number) {
        setZoom(Math.min(MAX_ZOOM, Math.max(PICKER_MIN_ZOOM, zoom + step)))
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
        setCameraTarget(place.coordinates)
        setPicked(place.coordinates)
        setZoom(TOWN_ZOOM)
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
        setZoom(settledZoom)
    }

    function handleConfirm() {
        if (!picked) return

        // popTo returns to the form already on the stack, and merge leaves the
        // fields the user filled in untouched
        navigation.popTo('FarmForm', { farmId, pickedCoordinates: picked }, { merge: true })
    }

    return (
        <View style={chooseLocationStyles.parentView}>

            <ScreenHeader
                title="Pick Location"
                left="back"
                align="left"
                onLeftPress={() => navigation.goBack()}
            />

            <View style={chooseLocationStyles.banner}>
                <MaterialDesignIcons
                    name="map-marker-outline"
                    size={CONTROL_GLYPH_SIZE}
                    color={COLORS.mutedInk}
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
                <Map
                    mapStyle={mapStyle}
                    coffeeMarkers={treeMarkers ?? []}
                    centre={cameraTarget}
                    zoom={zoom}
                    minZoom={PICKER_MIN_ZOOM}
                    showCompass
                    onMapPress={handleMapPress}
                    onRegionChange={handleRegionChange}
                >
                    {picked && <LocationMarker coordinate={picked} />}
                </Map>

                {searched &&
                    <View style={chooseLocationStyles.results}>
                        {results.length ?
                            results.map((place) => (
                                <Pressable
                                    key={place.id}
                                    style={chooseLocationStyles.resultRow}
                                    onPress={() => handleSelectPlace(place)}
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

                <Pressable style={chooseLocationStyles.styleChip} onPress={cycleStyle}>
                    <MaterialDesignIcons
                        name="layers-outline"
                        size={CONTROL_GLYPH_SIZE}
                        color={COLORS.onTabBar}
                    />
                    <Text style={chooseLocationStyles.styleChipLabel}>
                        {mapStyle.name.toUpperCase()}
                    </Text>
                </Pressable>

                <View style={chooseLocationStyles.zoomColumn}>
                    <Pressable
                        style={chooseLocationStyles.zoomButton}
                        onPress={() => handleZoom(ZOOM_STEP)}
                    >
                        <MaterialDesignIcons
                            name="plus"
                            size={CONTROL_GLYPH_SIZE}
                            color={COLORS.onTabBar}
                        />
                    </Pressable>

                    <Pressable
                        style={chooseLocationStyles.zoomButton}
                        onPress={() => handleZoom(-ZOOM_STEP)}
                    >
                        <MaterialDesignIcons
                            name="minus"
                            size={CONTROL_GLYPH_SIZE}
                            color={COLORS.onTabBar}
                        />
                    </Pressable>
                </View>

                <View style={chooseLocationStyles.scaleBar}>
                    <View style={[chooseLocationStyles.scaleBarRule, { width: scaleBar.width }]} />
                    <Text style={chooseLocationStyles.scaleBarLabel}>{scaleBar.label}</Text>
                </View>
            </View>

            <View style={[chooseLocationStyles.panel, { paddingBottom: chooseLocationStyles.panel.paddingBottom + bottomSpace }]}>
                <Text style={chooseLocationStyles.panelReading}>
                    {formatCoordinates(picked)}
                </Text>

                <View style={chooseLocationStyles.panelActions}>
                    <View style={chooseLocationStyles.cancelAction}>
                        <ActionButton
                            label="Cancel"
                            tone="quiet"
                            onPress={() => navigation.goBack()}
                        />
                    </View>

                    <View style={chooseLocationStyles.confirmAction}>
                        <ActionButton
                            label="Confirm Location"
                            onPress={handleConfirm}
                            disabled={!picked}
                        />
                    </View>
                </View>
            </View>

        </View>
    )
}
