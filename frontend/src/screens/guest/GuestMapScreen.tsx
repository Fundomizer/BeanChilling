import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import type { CameraRef } from "@maplibre/maplibre-react-native";
import ActionButton from "../../components/common/ActionButton";
import ScreenHeader from "../../components/common/ScreenHeader";
import FarmBoundaryLayer from "../../components/farm/FarmBoundaryLayer";
import FarmMapFooter from "../../components/farm/FarmMapFooter";
import Map from "../../components/farm/Map";
import TreeListSheet from "../../components/farm/TreeListSheet";
import { useGuestFarm } from "../../hooks/useFarm";
import { useResource } from "../../hooks/useResource";
import { useStreetsOrSatellite } from "../../hooks/useStreetsOrSatellite";
import { getFarmBoundary } from "../../services/farms/getBoundary";
import { getCoffeeMarkers } from "../../services/gis/getCoffeeMarkers";
import { getHarvestSummary } from "../../services/harvest/getHarvestSummary";
import { guestMapStyles as styles } from "../../styles/guest/guestMapStyles";
import { COLORS } from "../../styles/theme";
import { CoffeeTree } from "../../types/GISTypes";
import { RootStackParams } from "../../types/navigationTypes";
import { codeTail } from '../../utils/codeTail';
import { farmFitPoints, useFitFarmOnce } from "../../hooks/useFitFarmOnce";
import MapLoadError from "../../components/farm/MapLoadError";

type GuestMapNav = StackNavigationProp<RootStackParams, 'GuestMap'>;

// Same framing as the owner's map: the plot, with room to zoom out around it
const FARM_MIN_ZOOM = 12
const FARM_ZOOM = 16

/**
 * One farm's trees for a roaster (Figma "Map · Roaster"): numbered pins in
 * each variety's colour inside the farm's outline, the tree counts and the
 * latest harvest below, and the QR scanner one tap away. Read-only.
 */
export default function GuestMapScreen() {
    const navigation = useNavigation<GuestMapNav>()
    const { farmId } = useRoute<RouteProp<RootStackParams, 'GuestMap'>>().params

    const { data: farm } = useGuestFarm(farmId)
    const loadTrees = useCallback((signal?: AbortSignal) => getCoffeeMarkers(farmId, signal), [farmId])
    const { data: trees, error: treesError, reload: reloadTrees } = useResource<CoffeeTree[]>(loadTrees, "Couldn't load this farm's coffee trees")
    const loadBoundary = useCallback((signal?: AbortSignal) => getFarmBoundary(farmId, signal), [farmId])
    const { data: boundary } = useResource(loadBoundary, "Couldn't load this farm's boundary")
    const loadSummary = useCallback((signal?: AbortSignal) => getHarvestSummary(farmId, signal), [farmId])
    const { data: summary } = useResource(loadSummary, "Couldn't load harvests")

    const { mapStyle, toggleLabel, toggle } = useStreetsOrSatellite()
    const cameraRef = useRef<CameraRef>(null)
    // Open on the whole farm: its outline and its trees spread out
    const fitPoints = useMemo(() => farmFitPoints(boundary, trees), [boundary, trees])
    useFitFarmOnce(cameraRef, fitPoints, FARM_ZOOM)
    // A farm saved without a location still opens on its outline or trees;
    // with none of those either, the map opens on its default centre
    const centre = farm?.coordinates ?? fitPoints?.[0]
    const mapReady = !!farm && (!!centre || (boundary != null && !!trees))
    const [treeListVisible, setTreeListVisible] = useState(false)
    // A tapped pin shows that tree in a sheet first (Figma "Map · Tree selected · Roaster")
    const [selectedTree, setSelectedTree] = useState<CoffeeTree | null>(null)

    const allTrees = trees ?? []
    const latest = summary?.latest_harvest

    function handleLocateTree(tree: CoffeeTree) {
        cameraRef.current?.flyTo(tree.coordinates)
        setTreeListVisible(false)
        // Shows the tree's sheet too: the pins can't be reached with TalkBack,
        // so the list is how a screen reader user opens a tree (QA 2026-11-09, U4).
        setSelectedTree(tree)
    }

    return (
        <View style={styles.screen}>
            <ScreenHeader
                title={farm?.name ?? 'Farm'}
                titleSuffix={farm?.code ? codeTail(farm.code) : undefined}
                left="back"
                variant="appBar"
                onLeftPress={() => navigation.goBack()}
            />

            <View style={styles.mapArea}>
                {mapReady ? (
                    <Map
                        ref={cameraRef}
                        mapStyle={mapStyle}
                        centre={centre}
                        zoom={FARM_ZOOM}
                        minZoom={FARM_MIN_ZOOM}
                        uncontrolledCamera
                        coffeeMarkers={allTrees}
                        markerVariant="roaster"
                        selectedTreeId={selectedTree?.id}
                        onPinPress={setSelectedTree}
                    >
                        {boundary?.polygon && <FarmBoundaryLayer ring={boundary.polygon} claimed={boundary.claimed} />}
                    </Map>
                ) : (
                    // Waits for the farm's coordinates, as the owner's map does,
                    // so the camera never jumps under a gesture
                    <View style={styles.loading}>
                        <ActivityIndicator size="large" color={COLORS.rdPrimary} />
                    </View>
                )}
                {treesError && !trees && (
                    <MapLoadError message="Couldn't load this farm's trees. Check the connection and try again." onRetry={reloadTrees} />
                )}

                <View style={styles.styleToggle}>
                    <ActionButton label={toggleLabel} icon="layers-outline" tone="tonal" shape="pill" height={48} onPress={toggle} />
                </View>

                <Pressable
                    onPress={() => navigation.navigate('GuestScanQr')}
                    style={styles.scanFab}
                    accessibilityRole="button"
                    accessibilityLabel="Scan QR"
                >
                    <MaterialDesignIcons name="qrcode-scan" size={24} color={COLORS.rdOnPrimary} />
                    <Text style={styles.scanFabLabel}>Scan QR tag</Text>
                </Pressable>
            </View>

            <FarmMapFooter
                variant="roaster"
                treeCount={trees ? allTrees.length : Number(farm?.treeCount) || 0}
                arabicaCount={trees ? allTrees.filter((tree) => tree.coffeeType === 'arabica').length : Number(farm?.arabicaCount) || 0}
                robustaCount={trees ? allTrees.filter((tree) => tree.coffeeType === 'robusta').length : Number(farm?.robustaCount) || 0}
                latestHarvest={summary
                    ? latest ? { harvestDate: latest.harvest_date, quantity: String(latest.quantity_kg), unit: 'kg' } : null
                    : undefined}
                onTreesPress={() => setTreeListVisible(true)}
            />

            <TreeListSheet
                visible={treeListVisible}
                trees={allTrees}
                onLocate={handleLocateTree}
                onClose={() => setTreeListVisible(false)}
                emptyText="This farm has no trees documented yet."
            />

            <TreeListSheet
                visible={selectedTree !== null}
                trees={[]}
                selected={selectedTree}
                onLocate={handleLocateTree}
                onClose={() => setSelectedTree(null)}
                onViewProfile={(tree) => {
                    setSelectedTree(null)
                    navigation.navigate('GuestTreeDetails', { tree })
                }}
            />
        </View>
    )
}
