import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useState } from "react";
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
                        mapStyle={mapStyle}
                        centre={centre}
                        zoom={zoom}
                        minZoom={0}
                        uncontrolledCamera
                        onRegionChange={(_centre, newZoom) => setShownZoom(newZoom)}
                    >
                        {drawOrder.map((farm) => (
                            <FarmPinMarker
                                key={farm.id}
                                coordinate={farm.coordinates as [number, number]}
                                name={farm.name}
                                code={farm.code}
                                compact={!labelled.has(farm.id)}
                                selected={farm.id === selectedId}
                                onPress={() => setSelectedId(farm.id)}
                            />
                        ))}
                    </Map>
                ) : (
                    <View style={styles.loading}>
                        <ActivityIndicator size="large" color={COLORS.rdPrimary} />
                    </View>
                )}
                <View style={styles.styleToggle}>
                    <ActionButton label={toggleLabel} icon="layers-outline" tone="tonal" shape="pill" height={40} onPress={toggle} />
                </View>
            </View>

            {selected && (
                <View style={styles.farmSheet}>
                    <View style={styles.sheetHandle} />
                    <RoasterFarmCard
                        farm={selected}
                        onPress={() => ownsSelected
                            ? navigation.navigate('FarmDetails', { farmId: selected.id })
                            : navigation.navigate('GuestFarmDetails', { farmId: selected.id })}
                    />
                    <ActionButton
                        label="View trees on map"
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
