import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import { useWindowDimensions } from 'react-native';
import Map from './Map';
import FarmBoundaryLayer from './FarmBoundaryLayer';
import FarmPinMarker from '../roaster/FarmPinMarker';
import { getCoffeeMarkers } from '../../services/gis/getCoffeeMarkers';
import { BoundaryRing, getFarmBoundary } from '../../services/farms/getBoundary';
import { Farm } from '../../types/FarmTypes';
import { CoffeeTree, MapStyle } from '../../types/GISTypes';
import { frameCoordinates } from '../../utils/mapFraming';
import { farmsWithLabels, toLabelFarms } from '../../utils/farmLabelLayout';
import { FARM_FIT_MAX_ZOOM, FARM_FOCUS_ZOOM, farmsShowingTrees, farmsToLoad, legibleZoom } from '../../utils/farmMapTrees';

export type AllFarmsMapHandle = {
    /** Back out to every farm, as the map opened. */
    showAll: () => void;
    /** One step in (+1) or out (-1) from where the map is now. */
    zoomBy: (delta: number) => void;
    /** Fly to a place, e.g. the phone's own location. */
    flyTo: (centre: [number, number], zoom: number) => void;
};

interface AllFarmsMapProps {
    farms: Farm[];
    mapStyle: MapStyle;
    /** The signed-in owner: their own farms get the home pin. */
    owner: boolean;
    selectedId: string | null;
    onSelect: (farm: Farm | null) => void;
    onOpenTree: (tree: CoffeeTree) => void;
    /** The part of the screen the map shows through, to frame the farms in. */
    frame: { width: number; height: number };
    /** The part left showing once a farm is tapped (above its card), to fit its trees in. */
    fitFrame?: { width: number; height: number };
    /** Room kept clear around the farms when framing them (labels, overlays). */
    margins?: { x: number; y: number };
    /** The closest the opening view goes (one farm alone opens at this zoom). */
    maxZoom?: number;
    /** Shows each farm's tree count in its label (Home, Figma 580:6). */
    treeCounts?: boolean;
}

/**
 * Every farm on one map, names first, trees once zoomed in close: the
 * all-farms map (Figma "Map · All farms") and the owner's Home (Figma 580:6).
 * Tapping a farm's name flies to it and fits its trees.
 */
const AllFarmsMap = forwardRef<AllFarmsMapHandle, AllFarmsMapProps>(function AllFarmsMap({
    farms, mapStyle, owner, selectedId, onSelect, onOpenTree, frame, margins = { x: 150, y: 80 }, fitFrame, treeCounts = false, maxZoom,
}, ref) {
    const { fontScale } = useWindowDimensions()
    const located = farms.filter((farm) => farm.coordinates)
    const { centre, zoom } = frameCoordinates(located.map((farm) => farm.coordinates as [number, number]), frame, margins, maxZoom)

    // Where the user has moved the map to; the labels are laid out again for it
    const [shownZoom, setShownZoom] = useState<number | null>(null)
    const shownCentre = useRef<[number, number] | null>(null)
    const labelled = farmsWithLabels(toLabelFarms(located), shownZoom ?? zoom, selectedId, fontScale)
    // Pins first, labels last, so a label draws over a pin rather than under it
    const drawOrder = [...located].sort((a, b) => Number(labelled.has(a.id)) - Number(labelled.has(b.id)))

    // Trees: the tapped farm's, and every farm's once zoomed in close. Loaded
    // once per farm and kept, so zooming in and out doesn't refetch.
    const [treesByFarm, setTreesByFarm] = useState<Record<string, CoffeeTree[]>>({})
    // Each farm's outline, loaded with its trees
    const [boundaryByFarm, setBoundaryByFarm] = useState<Record<string, BoundaryRing>>({})
    // The ground each farm keeps where outlines overlap (nearest tree wins)
    const [claimedByFarm, setClaimedByFarm] = useState<Record<string, BoundaryRing[]>>({})
    const requested = useRef(new Set<string>())
    const loadIds = farmsToLoad(located.map((farm) => farm.id), shownZoom ?? zoom, selectedId)
    useEffect(() => {
        for (const farmId of loadIds) {
            if (requested.current.has(farmId)) continue
            requested.current.add(farmId)
            Promise.all([getCoffeeMarkers(farmId), getFarmBoundary(farmId).catch(() => null)])
                .then(([trees, boundary]) => {
                    if (boundary?.polygon) {
                        setBoundaryByFarm((current) => ({ ...current, [farmId]: boundary.polygon as BoundaryRing }))
                        if (boundary.claimed) setClaimedByFarm((current) => ({ ...current, [farmId]: boundary.claimed as BoundaryRing[] }))
                    }
                    setTreesByFarm((current) => ({ ...current, [farmId]: trees }))
                })
                // Not loaded (offline, say): the next time it's needed, try again
                .catch(() => requested.current.delete(farmId))
        }
    }, [loadIds])
    // A farm is its name until its trees stand apart on screen
    const treeFarmIds = farmsShowingTrees(treesByFarm, shownZoom ?? zoom)
    const shownTrees = treeFarmIds.flatMap((farmId) => treesByFarm[farmId] ?? [])

    // A move is replaced with an empty one once it has played, or MapLibre
    // would replay it (snapping the map back) whenever the screen re-renders
    const cameraRef = useRef<CameraRef>(null)
    const moveCamera = useCallback((to: [number, number], toZoom: number) => {
        cameraRef.current?.setCamera({ centerCoordinate: to, zoomLevel: toZoom, animationMode: 'easeTo', animationDuration: 600 })
        setTimeout(() => cameraRef.current?.setCamera({}), 900)
    }, [])

    const fitted = useRef<string | null>(null)
    useImperativeHandle(ref, () => ({
        showAll: () => {
            fitted.current = null
            if (centre) moveCamera(centre, zoom)
        },
        zoomBy: (delta: number) => {
            const from = shownCentre.current ?? centre
            if (from) moveCamera(from, (shownZoom ?? zoom) + delta)
        },
        flyTo: moveCamera,
    }), [centre, zoom, shownZoom, moveCamera])

    // Once the picked farm's trees are in, fit the map to them, never
    // stopping short of the zoom where tree pins are drawn (Robe, Nov 12)
    const selectedTrees = selectedId ? treesByFarm[selectedId] : undefined
    useEffect(() => {
        if (!selectedId) { fitted.current = null; return }
        if (!selectedTrees?.length || fitted.current === selectedId) return
        fitted.current = selectedId
        const treePoints = selectedTrees.map((tree) => tree.coordinates)
        const fit = frameCoordinates(treePoints, fitFrame ?? frame, { x: 24, y: 24 }, FARM_FIT_MAX_ZOOM)
        if (fit.centre) moveCamera(fit.centre, Math.max(fit.zoom, legibleZoom(treePoints)))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedId, selectedTrees, moveCamera])

    if (!centre) return null
    return (
        <Map
            ref={cameraRef}
            mapStyle={mapStyle}
            coffeeMarkers={shownTrees}
            markerVariant="roaster"
            onPinPress={onOpenTree}
            centre={centre}
            zoom={zoom}
            minZoom={0}
            uncontrolledCamera
            onRegionChange={(at, newZoom) => {
                shownCentre.current = at
                setShownZoom(newZoom)
            }}
        >
            {loadIds.map((farmId) => boundaryByFarm[farmId] ? (
                <FarmBoundaryLayer key={`boundary-${farmId}`} sourceId={`farm-boundary-${farmId}`} ring={boundaryByFarm[farmId]} claimed={claimedByFarm[farmId]} />
            ) : null)}
            {/* A farm whose trees are drawn steps its label aside: it would sit on the trees */}
            {drawOrder.filter((farm) => !treeFarmIds.includes(farm.id)).map((farm) => (
                <FarmPinMarker
                    key={farm.id}
                    coordinate={farm.coordinates as [number, number]}
                    name={farm.name}
                    code={treeCounts ? undefined : farm.code}
                    count={treeCounts ? farm.treeCount : undefined}
                    compact={!labelled.has(farm.id)}
                    own={owner && farm.access === 'owner'}
                    selected={farm.id === selectedId}
                    onPress={() => {
                        onSelect(farm)
                        moveCamera(farm.coordinates as [number, number], FARM_FOCUS_ZOOM)
                    }}
                />
            ))}
        </Map>
    )
})

export default AllFarmsMap
