import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CameraRef } from "@maplibre/maplibre-react-native";
import { ActivityIndicator, Text, View, useWindowDimensions } from "react-native";
import RoasterFarmCard from "../../components/farm/RoasterFarmCard";
import ActionButton from "../../components/common/ActionButton";
import ScreenHeader from "../../components/common/ScreenHeader";
import Map from "../../components/farm/Map";
import FarmPinMarker from "../../components/roaster/FarmPinMarker";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { useFarms } from "../../hooks/useFarms";
import { isGuest } from "../../services/auth/session";
import { useStreetsOrSatellite } from "../../hooks/useStreetsOrSatellite";
import { guestMapStyles as styles } from "../../styles/guest/guestMapStyles";
import { roasterStyles } from "../../styles/roaster/roasterStyles";
import { COLORS } from "../../styles/theme";
import { RootStackParams } from "../../types/navigationTypes";
import { frameCoordinates } from "../../utils/mapFraming";
import { farmsWithLabels, toLabelFarms } from "../../utils/farmLabelLayout";
import { FARM_FIT_MAX_ZOOM, FARM_FOCUS_ZOOM, farmsShowingTrees, farmsToLoad } from "../../utils/farmMapTrees";
import { getCoffeeMarkers } from "../../services/gis/getCoffeeMarkers";
import { BoundaryRing, getFarmBoundary } from "../../services/farms/getBoundary";
import FarmBoundaryLayer from "../../components/farm/FarmBoundaryLayer";
import { CoffeeTree } from "../../types/GISTypes";

type FarmsMapNav = StackNavigationProp<RootStackParams, 'GuestFarmsMap'>;

/**
 * Every farm on one map (Figma "Map · All farms" / "Farm selected"), opened
 * from the map card on Coffee farms, or on My farms for a signed-in owner,
 * where the list is their own farms. Tapping a farm's pin picks it: its card
 * slides up with "View trees on map", and the card opens its Farm details.
 */
export default function GuestFarmsMapScreen() {
    const navigation = useNavigation<FarmsMapNav>()
    const bottomSpace = useBottomSafeSpace()
    const { data: farms } = useFarms()
    const { mapStyle, toggleLabel, toggle } = useStreetsOrSatellite()
    const owner = !isGuest()
    const [selectedId, setSelectedId] = useState<string | null>(null)
    const selected = (farms ?? []).find((farm) => farm.id === selectedId) ?? null
    const ownsSelected = owner && selected?.access === 'owner'

    const { width, height, fontScale } = useWindowDimensions()
    const located = (farms ?? []).filter((farm) => farm.coordinates)
    // The map fills the screen below the 64dp bar; the margins keep each
    // farm's label, centred on it, clear of the edges and the style pill
    const { centre, zoom } = frameCoordinates(
        located.map((farm) => farm.coordinates as [number, number]),
        { width, height: height - 64 },
        { x: 150, y: 80 },
    )
    // Where the user has zoomed to; the labels are laid out again for it
    const [shownZoom, setShownZoom] = useState<number | null>(null)
    const labelled = farmsWithLabels(toLabelFarms(located), shownZoom ?? zoom, selectedId, fontScale)
    // Pins first, labels last, so a label draws over a pin rather than under it
    const drawOrder = [...located].sort((a, b) => Number(labelled.has(a.id)) - Number(labelled.has(b.id)))

    // Trees: the tapped farm's, and every farm's once zoomed in close.
    // Loaded once per farm and kept, so zooming in and out doesn't refetch.
    const [treesByFarm, setTreesByFarm] = useState<Record<string, CoffeeTree[]>>({})
    // Each farm's outline, loaded with its trees: it shows where the farm is
    // even while the farm is still drawn as its name
    const [boundaryByFarm, setBoundaryByFarm] = useState<Record<string, BoundaryRing>>({})
    // The ground each farm keeps where outlines overlap (nearest tree wins)
    const [claimedByFarm, setClaimedByFarm] = useState<Record<string, BoundaryRing[]>>({})
    const requested = useRef(new Set<string>())
    const loadIds = farmsToLoad(located.map((farm) => farm.id), shownZoom ?? zoom, selectedId)
    useEffect(() => {
        for (const farmId of loadIds) {
            if (requested.current.has(farmId)) continue
            requested.current.add(farmId)
            // Together, so fitting the map to a tapped farm sees both at once.
            // A missing outline is fine: the trees and name still show.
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

    // A tapped farm is flown to, close enough to see its trees. The move is
    // replaced with an empty one once it has played, or MapLibre would replay
    // it (snapping the map back) whenever the screen re-renders.
    const cameraRef = useRef<CameraRef>(null)
    const moveCamera = useCallback((centre: [number, number], toZoom: number) => {
        cameraRef.current?.setCamera({ centerCoordinate: centre, zoomLevel: toZoom, animationMode: 'easeTo', animationDuration: 600 })
        setTimeout(() => cameraRef.current?.setCamera({}), 900)
    }, [])
    // Roughly the map left above the farm sheet, where the trees should fit
    const visibleMap = { width, height: (height - 64) * 0.5 }
    const focusFarm = useCallback((coordinates: [number, number]) => moveCamera(coordinates, FARM_FOCUS_ZOOM), [moveCamera])

    // Once the picked farm's trees (and outline, when it has one) are in, fit
    // the map to the whole farm: its outline, which surrounds the trees, or
    // else the trees themselves
    const fitted = useRef<string | null>(null)
    const selectedTrees = selectedId ? treesByFarm[selectedId] : undefined
    const selectedBoundary = selectedId ? boundaryByFarm[selectedId] : undefined
    useEffect(() => {
        if (!selectedId || !selectedTrees?.length || fitted.current === selectedId) return
        fitted.current = selectedId
        const points = selectedBoundary?.length ? selectedBoundary : selectedTrees.map((tree) => tree.coordinates)
        const frame = frameCoordinates(points, visibleMap, { x: 24, y: 24 }, FARM_FIT_MAX_ZOOM)
        // The farm sheet pushes the map up rather than covering it, so the
        // map's own centre is already the middle of what is showing
        if (frame.centre) moveCamera(frame.centre, frame.zoom)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedId, selectedTrees, selectedBoundary, moveCamera])

    function openTree(tree: CoffeeTree) {
        const farm = located.find((f) => String(f.id) === String(tree.farmId))
        if (owner && farm?.access === 'owner') navigation.navigate('TreeDetails', { tree })
        else navigation.navigate('GuestTreeDetails', { tree })
    }

    return (
        <View style={[styles.screen, { paddingBottom: bottomSpace }]}>
            <ScreenHeader title="Farm map" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />
            <View style={styles.mapArea}>
                {farms && !centre ? (
                    <View style={styles.loading}>
                        <Text style={roasterStyles.bodySecondary}>No farm has a location set yet.</Text>
                    </View>
                ) : farms && centre ? (
                    <Map
                        ref={cameraRef}
                        mapStyle={mapStyle}
                        coffeeMarkers={shownTrees}
                        markerVariant="roaster"
                        onPinPress={openTree}
                        centre={centre}
                        zoom={zoom}
                        minZoom={0}
                        uncontrolledCamera
                        onRegionChange={(_centre, newZoom) => setShownZoom(newZoom)}
                    >
                        {loadIds.map((farmId) => boundaryByFarm[farmId] ? (
                            <FarmBoundaryLayer key={`boundary-${farmId}`} sourceId={`farm-boundary-${farmId}`} ring={boundaryByFarm[farmId]} claimed={claimedByFarm[farmId]} />
                        ) : null)}
                        {/* A farm whose trees are drawn steps its label aside: the label
                            would sit on the trees, and the card below names the farm */}
                        {drawOrder.filter((farm) => !treeFarmIds.includes(farm.id)).map((farm) => (
                            <FarmPinMarker
                                key={farm.id}
                                coordinate={farm.coordinates as [number, number]}
                                name={farm.name}
                                code={farm.code}
                                compact={!labelled.has(farm.id)}
                                own={owner && farm.access === 'owner'}
                                selected={farm.id === selectedId}
                                onPress={() => {
                                    setSelectedId(farm.id)
                                    focusFarm(farm.coordinates as [number, number])
                                }}
                            />
                        ))}
                    </Map>
                ) : (
                    <View style={styles.loading}>
                        <ActivityIndicator size="large" color={COLORS.rdPrimary} />
                    </View>
                )}
                <View style={styles.styleToggle}>
                    <ActionButton label={toggleLabel} icon="layers-outline" tone="tonal" shape="pill" height={48} onPress={toggle} />
                </View>
                {/* Zoomed in on one farm: one tap back out to every farm (Figma redesign row 4) */}
                {selectedId && centre && (
                    <View style={styles.showAll}>
                        <ActionButton
                            label="Show all farms"
                            icon="arrow-expand-all"
                            tone="tonal"
                            shape="pill"
                            height={48}
                            onPress={() => {
                                setSelectedId(null)
                                fitted.current = null
                                moveCamera(centre, zoom)
                            }}
                        />
                    </View>
                )}
            </View>

            {selected && (
                <View style={styles.farmSheet}>
                    <View style={styles.sheetHandle} />
                    {/* The owner's own farm among the others (the adviser asked for this to be unmistakable) */}
                    {owner && (
                        <Text style={styles.sheetTag}>{ownsSelected ? 'Your farm' : "Another owner's farm"}</Text>
                    )}
                    <RoasterFarmCard
                        farm={selected}
                        onPress={() => ownsSelected
                            ? navigation.navigate('FarmDetails', { farmId: selected.id })
                            : navigation.navigate('GuestFarmDetails', { farmId: selected.id })}
                    />
                    <ActionButton
                        label="Trees on map"
                        icon="map-outline"
                        tone="brand"
                        shape="pill"
                        height={56}
                        onPress={() => ownsSelected
                            ? navigation.navigate('ViewMap', { farmId: selected.id })
                            : navigation.navigate('GuestMap', { farmId: selected.id })}
                    />
                </View>
            )}
        </View>
    )
}
