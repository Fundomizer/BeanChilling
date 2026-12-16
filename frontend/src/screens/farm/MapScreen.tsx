import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Pressable, Text, View } from "react-native";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import { Snackbar } from "react-native-paper";
import type { CameraRef } from "@maplibre/maplibre-react-native";
import ActionButton from "../../components/common/ActionButton";
import ScreenHeader from "../../components/common/ScreenHeader";
import AddTreeSheet from "../../components/farm/AddTreeSheet";
import FarmMapFooter from "../../components/farm/FarmMapFooter";
import LocationMarker from "../../components/farm/LocationMarker";
import Map from "../../components/farm/Map";
import TreeListSheet from "../../components/farm/TreeListSheet";
import { useFarm } from "../../hooks/useFarm";
import { useStreetsOrSatellite } from "../../hooks/useStreetsOrSatellite";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { useRefreshOnFocus } from "../../hooks/useRefreshOnFocus";
import { useResource } from "../../hooks/useResource";
import { ApiError, ServerUnreachableError } from "../../services/apiClient";
import { isGuest } from "../../services/auth/session";
import { getConnectivity } from "../../services/offline/connectivity";
import { createCoffeeTree, deleteCoffeeTree, getCoffeeMarkers, queueNewTree } from "../../services/gis/getCoffeeMarkers";
import { treeLabel } from "../../utils/treeDisplayId";
import FarmPinMarker from "../../components/roaster/FarmPinMarker";
import { legibleZoom } from "../../utils/farmMapTrees";
import { metersBetween } from "../../utils/pinHitTest";

/** How near a tap must land to a "+" on the boundary (half its 48dp target). */
const PLUS_HIT_DP = 24
import { FarmBoundary, getFarmBoundary, resetFarmBoundary, saveFarmBoundary } from "../../services/farms/getBoundary";
import FarmBoundaryLayer from "../../components/farm/FarmBoundaryLayer";
import BoundaryEditor from "../../components/farm/BoundaryEditor";
import { Corner, edgeMidpoint, insertAfter, moveCorner, openRing, pointInRing, removeCorner, ringProblem, simplifyRing } from "../../utils/boundaryEdit";
import { confirmDestructive } from "../../utils/confirmDestructive";
import { uploadTreePhoto } from "../../services/photos/photoStorage";
import { describeApiError } from "../../utils/apiErrorMessage";
import { mapScreenStyles } from "../../styles/farm/mapScreenStyle";
import { guestMapStyles } from "../../styles/guest/guestMapStyles";
import { COLORS } from "../../styles/theme";
import { CoffeeTree } from "../../types/GISTypes";
import { LeafAttribute } from "../../constants/leafAttributes";
import { NewTreeDraft, RootStackParams } from "../../types/navigationTypes";
import { codeTail } from '../../utils/codeTail';
import { farmFitPoints, useFitFarmOnce } from "../../hooks/useFitFarmOnce";
import MapLoadError from "../../components/farm/MapLoadError";


// How much of the map the placing-a-tree prompt and buttons cover (dp), and the
// footer's reach at the bottom: a pin tapped there is centred so it stays in view
const GEOTAG_TOP_COVER = 220
const GEOTAG_BOTTOM_COVER = 120

type MapScreenNavigationProp = StackNavigationProp<RootStackParams, 'ViewMap'>;

// Wide enough to see the farm's whole neighbourhood, not just the plot itself
// -- MapLibre otherwise defaults this to the same value as the opening zoom,
// which is a floor equal to the start, i.e. no zooming out at all.
const FARM_MIN_ZOOM = 12
const FARM_ZOOM = 16

export type OtherTreeDetails = {
    coffeeType: CoffeeTree['coffeeType'],
    name: string,
    datePlanted: Date,
    // Read from the phone's own GPS the moment the tree photo was taken (or
    // placed by hand on the map as a fallback) -- see AddTreeSheet.
    coordinates: [number, number],
    address?: string,
    // Local files from the camera/gallery. Saving uploads them to Dropbox
    // (services/photos/photoStorage.ts); only the resulting paths go to the API.
    treePhotoUri?: string,
    leafPhotoUri?: string,
    leafAttributes: LeafAttribute[],
}

/**
 * MapScreen orchestrates the map view, edit tools, and annotation workflow.
 * It manages state for map styles, edit/annotate modes, and annotation storage.
 */
export default function MapScreen() {

    const navigation = useNavigation<MapScreenNavigationProp>()
    const route = useRoute<RouteProp<RootStackParams, 'ViewMap'>>();
    const { farmId, newTree, savedTree, savedNotice } = route.params
    // Back from Add tree with a tree saved: "Tree A85 saved to Canteen Farm" with Undo
    const [justSaved, setJustSaved] = useState<{ text: string; tree?: CoffeeTree } | null>(null)
    
    const { data: farm } = useFarm(farmId)
    // Browsing without an account: the map and its trees, nothing else
    const guest = isGuest()

    const loadCoffeeMarkers = useCallback(
        (signal?: AbortSignal) => getCoffeeMarkers(farmId, signal),
        [farmId],
    )
    const { data: coffeeMarkers, setData: setCoffeeMarkers, reload: reloadCoffeeMarkers, error: treesError } = useResource<CoffeeTree[]>(
        loadCoffeeMarkers,
        "Couldn't load this farm's coffee trees",
    )
    // Editing or deleting a tree happens on TreeDetailsScreen, which stays on
    // the nav stack above this one rather than remounting it -- refetch on
    // return so the map/footer reflect the change (same pattern as the
    // Home/Harvest/Profile tabs' useRefreshOnFocus).
    useRefreshOnFocus(reloadCoffeeMarkers)

    // The farm's outline: 15 m around the trees until the owner draws one.
    // Refetched with the trees, since the automatic outline follows them.
    const loadBoundary = useCallback((signal?: AbortSignal) => getFarmBoundary(farmId, signal), [farmId])
    const { data: boundary, setData: setBoundary, reload: reloadBoundary } = useResource<FarmBoundary>(
        loadBoundary,
        "Couldn't load this farm's boundary",
    )
    useRefreshOnFocus(reloadBoundary)


    const { mapStyle, toggleLabel, toggle } = useStreetsOrSatellite()
    // Only the farm's owner adds trees or draws its outline. (Without an
    // account the roaster map, GuestMapScreen, is used instead.)
    const canEdit = !guest && farm?.access === 'owner'
    // The boundary bar sits where the footer was, clear of the phone's navigation bar
    const bottomSpace = useBottomSafeSpace()

    // Add Coffee Tree flow. The sheet reads its own location from the phone's
    // GPS the moment the tree photo is taken (see AddTreeSheet); geotagMode
    // here is only the fallback for when that can't be had -- tapping the map
    // by hand -- reached via AddTreeSheet's onRequestManualPin.
    const [geotagMode, setGeotagMode] = useState<boolean>(false)
    const [manualPin, setManualPin] = useState<[number, number] | null>(null)
    // Max: the pin shown on the map while placing or adjusting a tree. A tap
    // moves it, and it only goes back to the sheet on "Use this spot", so the
    // farmer always sees where the new pin landed before the sheet covers the map.
    const [geotagPin, setGeotagPin] = useState<[number, number] | null>(null)
    const [mapAreaHeight, setMapAreaHeight] = useState(0)
    // Zoomed out until the pins would sit on top of each other, the farm is
    // its name again, as on the farm map (Robe, Nov 12): a blob of overlapping
    // pins said nothing. Tapping the name zooms back in to the trees.
    const [shownZoom, setShownZoom] = useState<number | null>(null)
    const treesZoom = useMemo(
        () => (coffeeMarkers && coffeeMarkers.length > 1 ? legibleZoom(coffeeMarkers.map((tree) => tree.coordinates)) : null),
        [coffeeMarkers],
    )
    const [addTreeSheetVisible, setAddTreeSheetVisible] = useState<boolean>(false)
    // Bumped only when a genuinely new tree starts (the FAB press below), so
    // AddTreeSheet resets its fields then and only then -- see its own doc.
    const [treeSessionKey, setTreeSessionKey] = useState(0)
    // Filled in from a leaf scan ("Add as new tree"); null for a tree started on the map
    const [treeDraft, setTreeDraft] = useState<NewTreeDraft | null>(null)
    // "Save & add next": what the next tree starts with
    const [treeCarryOver, setTreeCarryOver] = useState<Pick<OtherTreeDetails, 'coffeeType' | 'datePlanted'> | null>(null)

    // Arrived from the Scanner with a leaf scan: open the sheet straight away,
    // already holding the leaf photo, its variety, attributes and location
    useEffect(() => {
        if (!newTree) return
        setSaveTreeError(null)
        setTreeDraft(newTree)
        setTreeCarryOver(null)
        setManualPin(null)
        setTreeSessionKey((key) => key + 1)
        setAddTreeSheetVisible(true)
        navigation.setParams({ newTree: undefined })
    }, [newTree, navigation])
    const [saveTreeError, setSaveTreeError] = useState<string | null>(null)
    useEffect(() => {
        if (!savedTree && !savedNotice) return
        setJustSaved({
            text: savedNotice ?? `Tree ${savedTree ? treeLabel(savedTree) : ''} saved${farm ? ` to ${farm.name}` : ''}`,
            tree: savedTree,
        })
        reloadCoffeeMarkers()
        reloadBoundary()
        navigation.setParams({ savedTree: undefined, savedNotice: undefined })
    }, [savedTree, savedNotice, farm, navigation, reloadCoffeeMarkers, reloadBoundary])
    const [treeListVisible, setTreeListVisible] = useState<boolean>(false)

    // Edit Boundary: the owner taps the corners in order, then saves.
    const [boundaryEditMode, setBoundaryEditMode] = useState<boolean>(false)
    const [draftCorners, setDraftCorners] = useState<[number, number][]>([])
    const [savingBoundary, setSavingBoundary] = useState<boolean>(false)

    // The corner last touched: "Remove point" removes it, and a tap on the map adds after it
    const [selectedCorner, setSelectedCorner] = useState<number | null>(null)
    // Every outline before an edit, so Undo steps back through drags, adds and
    // removes alike (it used to just drop the last corner)
    const [cornerHistory, setCornerHistory] = useState<Corner[][]>([])
    const hasBoundaryChanges = cornerHistory.length > 0
    const hasBoundaryChangesRef = useRef(false)
    hasBoundaryChangesRef.current = hasBoundaryChanges

    // A corner being held and dragged: the outline is drawn through it live
    const [dragPreview, setDragPreview] = useState<{ index: number, to: Corner } | null>(null)

    function applyBoundaryEdit(next: Corner[], nextSelected: number | null) {
        setCornerHistory((history) => [...history, draftCorners])
        setDraftCorners(next)
        setSelectedCorner(nextSelected)
    }

    function handleUndoBoundary() {
        if (cornerHistory.length === 0) return
        setDraftCorners(cornerHistory[cornerHistory.length - 1])
        setCornerHistory((history) => history.slice(0, -1))
        setSelectedCorner(null)
    }

    // Leaving with unsaved changes asks first: the back arrow sits right where
    // a thumb reaching for the map's top edge lands
    const leaveBoundaryEdit = useCallback(async () => {
        if (hasBoundaryChangesRef.current) {
            const discard = await confirmDestructive({
                title: 'Discard boundary changes?',
                message: "The points you moved, added or removed won't be saved.",
                confirmLabel: 'Discard',
                cancelLabel: 'Keep editing',
                emphasis: 'cancel',
            })
            if (!discard) return
        }
        setBoundaryEditMode(false)
    }, [])

    // The phone's back button leaves boundary editing, same as the header's
    // back arrow, instead of closing the whole map
    useEffect(() => {
        if (!boundaryEditMode) return

        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            leaveBoundaryEdit()
            return true
        })
        return () => subscription.remove()
    }, [boundaryEditMode, leaveBoundaryEdit])

    function handleEditBoundaryPress() {
        // Starts from the outline on the map (drawn, or 15 m around the
        // trees), so a corner can be dragged instead of redrawing them all
        const ring = openRing(boundary?.polygon)
        const corners = boundary?.edited ? ring : simplifyRing(ring)
        setDraftCorners(corners)
        setSelectedCorner(null)
        setCornerHistory([])
        setBoundaryEditMode(true)
        // Every corner in view, below the instructions card: the editor opened
        // on the trees with most corners off the screen (QA 2026-11-09, U9).
        if (corners.length > 0) {
            const lngs = corners.map((corner) => corner[0])
            const lats = corners.map((corner) => corner[1])
            cameraRef.current?.fitBounds(
                [Math.max(...lngs), Math.max(...lats)],
                [Math.min(...lngs), Math.min(...lats)],
                [200, 48, 140, 48],
                500,
            )
            // MapLibre keeps the last camera move and plays it again whenever
            // the camera re-renders, which happened on every corner moved: the
            // map zoomed back in after each adjustment (user feedback, Nov 11).
            // Replace the move with an empty one once it has played.
            setTimeout(() => cameraRef.current?.setCamera({}), 650)
        }
    }

    function handleBoundaryMapPress(event: any) {
        const { geometry } = event
        const corner: [number, number] = [geometry.coordinates[0], geometry.coordinates[1]]
        // A tap on a "+" (Android): on a real phone the finger always moves a
        // little, the map takes the touch, and the "+" button never fired, so
        // nothing was added (Robe, Nov 12). The map's own tap is matched to
        // the nearest "+" within a finger's reach instead.
        const edges = draftCorners.length >= 3 ? draftCorners.length : Math.max(0, draftCorners.length - 1)
        if (edges > 0 && shownZoom !== null) {
            const metresPerDp = (40075016.686 * Math.cos((corner[1] * Math.PI) / 180)) / 512 / 2 ** shownZoom
            // A tap on a point picks it (so "Remove this point" can delete it),
            // even when the finger moved and the point's own tap was lost
            let nearestCorner: { index: number, distance: number } | null = null
            draftCorners.forEach((point, index) => {
                const distance = metersBetween(corner, point) / metresPerDp
                if (distance <= PLUS_HIT_DP && (!nearestCorner || distance < nearestCorner.distance)) nearestCorner = { index, distance }
            })
            if (nearestCorner) {
                setSelectedCorner((nearestCorner as { index: number }).index)
                return
            }
            let best: { index: number, distance: number } | null = null
            for (let index = 0; index < edges; index++) {
                const distance = metersBetween(corner, edgeMidpoint(draftCorners, index)) / metresPerDp
                if (distance <= PLUS_HIT_DP && (!best || distance < best.distance)) best = { index, distance }
            }
            if (best) {
                applyBoundaryEdit(insertAfter(draftCorners, best.index, edgeMidpoint(draftCorners, best.index)), best.index + 1)
                return
            }
        }
        applyBoundaryEdit(insertAfter(draftCorners, selectedCorner, corner), selectedCorner === null ? null : selectedCorner + 1)
    }

    async function handleSaveBoundary() {
        // Said instead of a Save that silently does nothing (fewer than 3
        // corners) or saves a crossing outline (QA 2026-11-09, B2)
        const problem = ringProblem(draftCorners)
        if (problem) {
            setSaveTreeError(problem)
            return
        }
        setSavingBoundary(true)
        try {
            setBoundary(await saveFarmBoundary(farmId, draftCorners))
            setBoundaryEditMode(false)
        } catch (cause) {
            setSaveTreeError(describeApiError(cause, { validation_error: 'Tap at least 3 different corners.' }))
        } finally {
            setSavingBoundary(false)
        }
    }

    async function handleResetBoundary() {
        const reset = await confirmDestructive({
            title: 'Reset to the automatic outline?',
            message: 'Your drawn boundary is replaced by the one drawn 15 m around your trees.',
            confirmLabel: 'Reset',
            cancelLabel: 'Keep mine',
        })
        if (!reset) return
        setSavingBoundary(true)
        try {
            setBoundary(await resetFarmBoundary(farmId))
            setBoundaryEditMode(false)
        } catch (cause) {
            setSaveTreeError(describeApiError(cause, {}))
        } finally {
            setSavingBoundary(false)
        }
    }

    const cameraRef = useRef<CameraRef>(null)
    const zoomedOut = !geotagMode && !boundaryEditMode && treesZoom !== null && shownZoom !== null && shownZoom < treesZoom - 1.25
    const nameSpot: [number, number] | null = coffeeMarkers?.length
        ? [coffeeMarkers.reduce((sum, tree) => sum + tree.coordinates[0], 0) / coffeeMarkers.length,
            coffeeMarkers.reduce((sum, tree) => sum + tree.coordinates[1], 0) / coffeeMarkers.length]
        : null
    function zoomToTrees() {
        if (!nameSpot || treesZoom === null) return
        cameraRef.current?.setCamera({ centerCoordinate: nameSpot, zoomLevel: treesZoom, animationMode: 'easeTo', animationDuration: 500 })
        setTimeout(() => cameraRef.current?.setCamera({}), 800)
    }
    // Open on the whole farm: its outline and its trees spread out
    // Fit the trees when there are any: the outline is drawn 15 m around them,
    // and fitting it left the pins touching (the trees stand 2 to 3 m apart)
    const fitPoints = useMemo(
        () => (coffeeMarkers && coffeeMarkers.length > 0 ? coffeeMarkers.map((tree) => tree.coordinates) : farmFitPoints(boundary, coffeeMarkers)),
        [boundary, coffeeMarkers],
    )
    // Opens close enough for the tree pins to stand apart, not on the farm
    // name (a big outline fitted on screen was too far out for the pins)
    useFitFarmOnce(cameraRef, fitPoints, Math.max(FARM_ZOOM, (treesZoom ?? 0) - 1), 210)
    // A farm saved without a location still opens on its outline or trees;
    // with none of those either, the map opens on its default centre
    const centre = farm?.coordinates ?? fitPoints?.[0]
    const mapReady = !!farm && (!!centre || (boundary != null && !!coffeeMarkers))

    /** Opens the sheet for a brand-new tree -- resets its fields via the session key. */
    function handleAddTreePress() {
        // The 3-step Add tree (Figma redesign row 2) replaced the sheet
        if (farm) {
            navigation.navigate('AddTree', { farmId: farm.id })
            return
        }
        setSaveTreeError(null)
        setTreeDraft(null)
        setTreeCarryOver(null)
        setManualPin(null)
        setTreeSessionKey((key) => key + 1)
        setAddTreeSheetVisible(true)
    }

    /** The sheet couldn't get a GPS fix (or the farmer wants to nudge the pin) -- fall back to tapping the map. */
    function handleRequestManualPin(current: [number, number] | null = null) {
        setAddTreeSheetVisible(false)
        setGeotagPin(current)
        setGeotagMode(true)
        // Adjusting: bring the tree's current pin into view, it may be off screen
        if (current) cameraRef.current?.flyTo(current)
    }

    function handleConfirmGeotagPress() {
        if (!geotagPin) return
        // A new array, so the sheet adopts it even when the spot is unchanged
        setManualPin([geotagPin[0], geotagPin[1]])
        setGeotagPin(null)
        setGeotagMode(false)
        setAddTreeSheetVisible(true)
    }

    function handleCancelManualGeotagPress() {
        setGeotagMode(false)
        setGeotagPin(null)
        // Resume the sheet exactly as the farmer left it -- no new pin, no reset
        setAddTreeSheetVisible(true)
    }

    /**
     * Whether a spot is outside the outline the owner drew. Only a drawn
     * outline holds trees in: the automatic one is made from the trees, so it
     * has to be free to grow as the next tree is added.
     */
    function isOutsideDrawnBoundary(spot: [number, number]): boolean {
        return Boolean(boundary?.edited && boundary.polygon && !pointInRing(spot, boundary.polygon as Corner[]))
    }

    const OUTSIDE_BOUNDARY = "That spot is outside the farm boundary. Place the tree inside it, or edit the boundary first."

    function handleGeotagMapPress(event: any) {
        if (!geotagMode) return;

        const { geometry } = event
        if (isOutsideDrawnBoundary([geometry.coordinates[0], geometry.coordinates[1]])) {
            // Stay in place-a-tree mode so the next tap can land inside
            setSaveTreeError(OUTSIDE_BOUNDARY)
            return
        }
        const spot: [number, number] = [geometry.coordinates[0], geometry.coordinates[1]]
        setGeotagPin(spot)
        // A tap under the prompt at the top, or near the bottom edge, would leave
        // the pin hidden behind the buttons: centre the map on it instead
        const y = event?.properties?.screenPointY
        if (typeof y === 'number' && mapAreaHeight > 0 && (y < GEOTAG_TOP_COVER || y > mapAreaHeight - GEOTAG_BOTTOM_COVER)) {
            cameraRef.current?.flyTo(spot)
        }
    }

    function handleCancelAddTree() {
        setSaveTreeError(null);
        setManualPin(null);
        setAddTreeSheetVisible(false);
    }

    /** A tree was saved: close the sheet, or start the next one on the same row. */
    function finishAddTree(details: OtherTreeDetails, addNext: boolean, notice: string | null) {
        if (addNext) {
            setTreeCarryOver({ coffeeType: details.coffeeType, datePlanted: details.datePlanted })
            setTreeDraft(null)
            setManualPin(null)
            setTreeSessionKey((key) => key + 1)
            setSaveTreeError(notice ?? 'Tree saved. Take the next tree\'s photo.')
            return
        }
        setTreeCarryOver(null)
        setAddTreeSheetVisible(false)
        if (notice) setSaveTreeError(notice)
    }

    async function handleSaveTree(details: OtherTreeDetails, addNext = false) {
        if (!farm) return;
        setSaveTreeError(null)

        // Covers a photo's GPS fix as well as a tapped spot
        if (isOutsideDrawnBoundary(details.coordinates)) {
            setSaveTreeError(OUTSIDE_BOUNDARY)
            return
        }

        // Blank is fine: a tree with no name is called by its ID (SCP-01-A001)
        const name = details.name

        // Offline -- or the server dropping out partway -- the tree waits on
        // the phone; the map shows it at once (marked) from the outbox
        const keepOnPhone = async () => {
            await queueNewTree(
                farm.id,
                farm.name,
                {
                    name,
                    coffeeType: details.coffeeType,
                    datePlanted: details.datePlanted,
                    coordinates: details.coordinates,
                    address: details.address,
                    leafAttributes: details.leafAttributes,
                },
                { tree: details.treePhotoUri, leaf: details.leafPhotoUri },
            )
            finishAddTree(details, addNext, "Saved on this phone. It will upload once you're back online and have confirmed its variety.")
        }
        if (getConnectivity() === 'offline') return keepOnPhone()

        // Photos go straight to Dropbox first; the tree then saves with their paths.
        let treePhotoPath: string | undefined
        let leafPhotoPath: string | undefined
        let notice: string | null = null
        try {
            [treePhotoPath, leafPhotoPath] = await Promise.all([
                details.treePhotoUri ? uploadTreePhoto(farm.id, details.treePhotoUri, 'tree') : undefined,
                details.leafPhotoUri ? uploadTreePhoto(farm.id, details.leafPhotoUri, 'leaf') : undefined,
            ])
        } catch (cause) {
            if (cause instanceof ServerUnreachableError) return keepOnPhone()
            if (cause instanceof ApiError && cause.status === 503) {
                // The server has no Dropbox credentials yet. Don't lose the tree
                // over that: save it without photos and say so.
                notice = "Tree saved without its photos. Photo storage isn't set up on the server yet."
            } else {
                setSaveTreeError("Couldn't upload the photos. Check your connection and try again.")
                return
            }
        }

        try {
            const savedTree = await createCoffeeTree(farm.id, {
                name,
                coffeeType: details.coffeeType,
                datePlanted: details.datePlanted,
                coordinates: details.coordinates,
                address: details.address,
                leafAttributes: details.leafAttributes,
                treePhotoPath,
                leafPhotoPath,
            })
            setCoffeeMarkers([...(coffeeMarkers ?? []), savedTree]);
            reloadBoundary()
            finishAddTree(details, addNext, notice)
        } catch (cause) {
            if (cause instanceof ServerUnreachableError) return keepOnPhone()
            setSaveTreeError(describeApiError(cause, {}, "Couldn't save this tree. Check your connection and try again."))
        }
    }

    function handleLocateTree(tree: CoffeeTree) {
        cameraRef.current?.flyTo(tree.coordinates)
        setTreeListVisible(false)
        // Shows the tree's sheet too: the pins can't be reached with TalkBack,
        // so the list is how a screen reader user opens a tree (QA 2026-11-09, U4).
        setSelectedTree(tree)
    }

    // A tapped pin shows that tree in a sheet first (Figma "Map · Tree
    // selected"); its profile is one more tap
    const [selectedTree, setSelectedTree] = useState<CoffeeTree | null>(null)

    function handleTreePress(tree: CoffeeTree) {
        setSelectedTree(tree)
    }

    return (
        <View style={mapScreenStyles.parentView}>

            {boundaryEditMode ? (
                <ScreenHeader
                    title="Edit farm boundary"
                    left="back"
                    variant="appBar"
                    onLeftPress={leaveBoundaryEdit}
                    // Reset is rare and replaces the drawn outline, so it sits up
                    // here, away from Undo and Save under the thumb
                    right={boundary?.edited ? (
                        <Pressable
                            onPress={handleResetBoundary}
                            disabled={savingBoundary}
                            style={mapScreenStyles.boundaryResetButton}
                            accessibilityRole="button"
                        >
                            <Text style={mapScreenStyles.boundaryReset}>Reset to auto</Text>
                        </Pressable>
                    ) : undefined}
                />
            ) : (
                <ScreenHeader
                    title={farm?.name ?? 'Farm'}
                    titleSuffix={farm?.code ? codeTail(farm.code) : undefined}
                    left="back"
                    variant="appBar"
                    onLeftPress={() => navigation.goBack()}
                />
            )}

            <View style={mapScreenStyles.mapArea} onLayout={(event) => setMapAreaHeight(event.nativeEvent.layout.height)}>
                {mapReady ? (
                    <Map
                        ref={cameraRef}
                        mapStyle={mapStyle}
                        centre={centre}
                        zoom={FARM_ZOOM}
                        minZoom={FARM_MIN_ZOOM}
                        uncontrolledCamera
                        coffeeMarkers={zoomedOut ? [] : coffeeMarkers ?? []}
                        markerVariant="roaster"
                        selectedTreeId={selectedTree?.id}
                        onRegionChange={(_centre, newZoom) => setShownZoom(newZoom)}
                        // While placing a new tree, a tap near an existing one places the pin
                        onPinPress={geotagMode || boundaryEditMode ? undefined : handleTreePress}
                        onMapPress={boundaryEditMode ? handleBoundaryMapPress : handleGeotagMapPress}
                    >
                        {boundary?.polygon && !boundaryEditMode && <FarmBoundaryLayer ring={boundary.polygon} claimed={boundary.claimed} />}
                        {boundaryEditMode && <FarmBoundaryLayer ring={dragPreview ? moveCorner(draftCorners, dragPreview.index, dragPreview.to) : draftCorners} draft />}
                        {geotagMode && geotagPin && <LocationMarker coordinate={geotagPin} />}
                        {zoomedOut && farm && nameSpot && (
                            <FarmPinMarker coordinate={nameSpot} name={farm.name} code={farm.code} own onPress={zoomToTrees} />
                        )}
                        {boundaryEditMode && (
                            <BoundaryEditor
                                corners={draftCorners}
                                selected={selectedCorner}
                                onSelect={setSelectedCorner}
                                onMove={(index, to) => applyBoundaryEdit(moveCorner(draftCorners, index, to), selectedCorner)}
                                onDragging={(index, to) => setDragPreview(to ? { index, to } : null)}
                                tapSlopMetres={shownZoom !== null && draftCorners[0]
                                    ? (12 * 40075016.686 * Math.cos((draftCorners[0][1] * Math.PI) / 180)) / 512 / 2 ** shownZoom
                                    : 0}
                                onInsertAfter={(index) => applyBoundaryEdit(insertAfter(draftCorners, index, edgeMidpoint(draftCorners, index)), index + 1)}
                            />
                        )}
                    </Map>
                ) : (
                    // Not just cosmetic: mounting the map before the farm's real
                    // coordinates are known would open it on the map's own
                    // placeholder centre, which used to need a forced jump once
                    // the real one arrived. Interacting with the map right as
                    // that jump landed could leave the gesture recognizer
                    // desynced -- the map looked "stuck" until the screen was
                    // reopened. Waiting here means the camera is never moved out
                    // from under a gesture in progress.
                    <View style={mapScreenStyles.mapLoading}>
                        <ActivityIndicator size="large" color={COLORS.arabicaGreen} />
                    </View>
                )}
                {treesError && !coffeeMarkers && (
                    <MapLoadError message="Couldn't load this farm's trees. Check the connection and try again." onRetry={reloadCoffeeMarkers} />
                )}
                {!geotagMode && !boundaryEditMode && (
                    <>
                        {canEdit && (
                            <View style={mapScreenStyles.boundaryPill}>
                                <ActionButton
                                    label="Edit boundary"
                                    icon="pencil-outline"
                                    tone="tonal"
                                    shape="pill"
                                    height={48}
                                    onPress={handleEditBoundaryPress}
                                />
                            </View>
                        )}
                        <View style={guestMapStyles.styleToggle}>
                            <ActionButton label={toggleLabel} icon="layers-outline" tone="tonal" shape="pill" height={48} onPress={toggle} />
                        </View>
                    </>
                )}

                {!geotagMode && !boundaryEditMode && !addTreeSheetVisible && (
                    canEdit ? (
                        <Pressable onPress={handleAddTreePress} style={guestMapStyles.scanFab} accessibilityRole="button" accessibilityLabel="Add tree">
                            <MaterialDesignIcons name="plus" size={24} color={COLORS.rdOnPrimary} />
                            <Text style={guestMapStyles.scanFabLabel}>Add tree</Text>
                        </Pressable>
                    ) : (
                        <Pressable onPress={() => navigation.navigate('ScanQr')} style={guestMapStyles.scanFab} accessibilityRole="button" accessibilityLabel="Scan QR">
                            <MaterialDesignIcons name="qrcode-scan" size={24} color={COLORS.rdOnPrimary} />
                            <Text style={guestMapStyles.scanFabLabel}>Scan QR</Text>
                        </Pressable>
                    )
                )}
            </View>

            {boundaryEditMode ? (
                // Everything the edit needs is down here in thumb reach, and Save,
                // the one main action, is the widest target
                <View style={[mapScreenStyles.boundaryBar, { paddingBottom: 16 + bottomSpace }]}>
                    {selectedCorner !== null && draftCorners[selectedCorner] && (
                        <ActionButton
                            label="Remove this point"
                            icon="minus-circle-outline"
                            tone="brandOutline"
                            shape="pill"
                            height={48}
                            onPress={() => applyBoundaryEdit(removeCorner(draftCorners, selectedCorner), null)}
                            disabled={savingBoundary}
                        />
                    )}
                    <View style={mapScreenStyles.boundaryBarActions}>
                        <ActionButton
                            label="Undo"
                            icon="undo"
                            tone="brandOutline"
                            shape="pill"
                            height={56}
                            onPress={handleUndoBoundary}
                            disabled={!hasBoundaryChanges || savingBoundary}
                        />
                        <View style={mapScreenStyles.boundarySave}>
                            <ActionButton
                                label={savingBoundary ? 'Saving…' : 'Save boundary'}
                                icon="check"
                                tone="brand"
                                shape="pill"
                                height={56}
                                onPress={handleSaveBoundary}
                                disabled={draftCorners.length < 3 || savingBoundary}
                            />
                        </View>
                    </View>
                </View>
            ) : (
            <View>
                {/* Counted from the markers on the map, which a save updates
                    straight away -- the farm record above is fetched once, so
                    its counts would stay stale until the screen reopened. */}
                <FarmMapFooter
                    variant="roaster"
                    treeCount={coffeeMarkers ? coffeeMarkers.length : Number(farm?.treeCount) || 0}
                    arabicaCount={coffeeMarkers
                        ? coffeeMarkers.filter((tree) => tree.coffeeType === 'arabica').length
                        : Number(farm?.arabicaCount) || 0}
                    robustaCount={coffeeMarkers
                        ? coffeeMarkers.filter((tree) => tree.coffeeType === 'robusta').length
                        : Number(farm?.robustaCount) || 0}
                    onTreesPress={() => setTreeListVisible(true)}
                />
            </View>
            )}

            {geotagMode && (
                <View style={mapScreenStyles.geotagBanner} pointerEvents="box-none">
                    <View style={mapScreenStyles.geotagPrompt}>
                        <Text style={mapScreenStyles.geotagPromptLabel}>
                            {geotagPin ? 'Tap again to move the pin' : 'Tap map to place tree'}
                        </Text>
                    </View>

                    <View style={mapScreenStyles.geotagActions}>
                        <Pressable
                            style={mapScreenStyles.geotagCancel}
                            onPress={handleCancelManualGeotagPress}
                            accessibilityRole="button"
                        >
                            <Text style={mapScreenStyles.geotagCancelLabel}>Cancel</Text>
                        </Pressable>
                        {geotagPin && (
                            <Pressable
                                style={mapScreenStyles.geotagConfirm}
                                onPress={handleConfirmGeotagPress}
                                accessibilityRole="button"
                            >
                                <Text style={mapScreenStyles.geotagConfirmLabel}>Use this spot</Text>
                            </Pressable>
                        )}
                    </View>
                </View>
            )}

            {boundaryEditMode && (
                <View style={mapScreenStyles.boundaryCard} pointerEvents="none">
                    <Text style={mapScreenStyles.boundaryCardTitle}>
                        {boundary?.edited ? 'Your drawn boundary' : 'Drawn 15 m around your trees'}
                    </Text>
                    <Text style={mapScreenStyles.boundaryCardBody}>
                        {draftCorners.length < 3
                            ? `Tap the farm's corners in order (${draftCorners.length} of at least 3 so far).`
                            : 'Hold and drag a point to move it. Tap + on a line to add one. Tap a point, then Remove this point.'}
                    </Text>
                </View>
            )}

            <TreeListSheet
                visible={treeListVisible}
                trees={coffeeMarkers ?? []}
                onLocate={handleLocateTree}
                onClose={() => setTreeListVisible(false)}
            />

            <TreeListSheet
                visible={selectedTree !== null}
                trees={[]}
                selected={selectedTree}
                onLocate={handleLocateTree}
                onClose={() => setSelectedTree(null)}
                onViewProfile={(tree) => {
                    setSelectedTree(null)
                    navigation.navigate('TreeDetails', { tree })
                }}
            />

            {/* Just saved from Add tree: say so, with Undo and a way to the tree (Figma "Tree saved") */}
            <Snackbar
                visible={justSaved !== null}
                onDismiss={() => setJustSaved(null)}
                duration={Snackbar.DURATION_LONG}
                action={justSaved?.tree ? {
                    label: 'Undo',
                    onPress: async () => {
                        const tree = justSaved.tree!
                        setJustSaved(null)
                        setCoffeeMarkers((markers) => (markers ?? []).filter((marker) => marker.id !== tree.id))
                        try { await deleteCoffeeTree(tree) } catch { setSaveTreeError("Couldn't undo. Delete the tree from its page.") }
                        reloadBoundary()
                    },
                } : undefined}
            >
                {justSaved?.text ?? ''}
            </Snackbar>

            <Snackbar
                // With the Add tree sheet open the sheet shows the message itself
                visible={saveTreeError !== null && !addTreeSheetVisible}
                onDismiss={() => setSaveTreeError(null)}
                duration={Snackbar.DURATION_SHORT}
            >
                {saveTreeError}
            </Snackbar>

            <AddTreeSheet
                visible={addTreeSheetVisible}
                sessionKey={treeSessionKey}
                draft={treeDraft}
                carryOver={treeCarryOver}
                manualPin={manualPin}
                onRequestManualPin={handleRequestManualPin}
                onSave={handleSaveTree}
                onCancel={handleCancelAddTree}
                notice={saveTreeError}
            />

        </View>
    )
}
