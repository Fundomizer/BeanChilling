import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useRef, useState } from "react";
import AllFarmsMap, { AllFarmsMapHandle } from "../../components/farm/AllFarmsMap";
import { ActivityIndicator, Text, View, useWindowDimensions } from "react-native";
import RoasterFarmCard from "../../components/farm/RoasterFarmCard";
import ActionButton from "../../components/common/ActionButton";
import ScreenHeader from "../../components/common/ScreenHeader";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { useFarms } from "../../hooks/useFarms";
import { isGuest } from "../../services/auth/session";
import { useStreetsOrSatellite } from "../../hooks/useStreetsOrSatellite";
import { guestMapStyles as styles } from "../../styles/guest/guestMapStyles";
import { roasterStyles } from "../../styles/roaster/roasterStyles";
import { COLORS } from "../../styles/theme";
import { RootStackParams } from "../../types/navigationTypes";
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

    const { width, height } = useWindowDimensions()
    const located = (farms ?? []).filter((farm) => farm.coordinates)
    const mapRef = useRef<AllFarmsMapHandle>(null)

    function openTree(tree: CoffeeTree) {
        const farm = located.find((f) => String(f.id) === String(tree.farmId))
        if (owner && farm?.access === 'owner') navigation.navigate('TreeDetails', { tree })
        else navigation.navigate('GuestTreeDetails', { tree })
    }

    return (
        <View style={[styles.screen, { paddingBottom: bottomSpace }]}>
            <ScreenHeader title="Farm map" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />
            <View style={styles.mapArea}>
                {farms && located.length === 0 ? (
                    <View style={styles.loading}>
                        <Text style={roasterStyles.bodySecondary}>No farm has a location set yet.</Text>
                    </View>
                ) : farms ? (
                    <AllFarmsMap
                        ref={mapRef}
                        farms={farms}
                        mapStyle={mapStyle}
                        owner={owner}
                        selectedId={selectedId}
                        onSelect={(farm) => setSelectedId(farm?.id ?? null)}
                        onOpenTree={openTree}
                        // The map fills the screen below the 64dp bar; the
                        // tapped farm's trees fit the half above its card
                        frame={{ width, height: height - 64 }}
                        fitFrame={{ width, height: (height - 64) * 0.5 }}
                    />
                ) : (
                    <View style={styles.loading}>
                        <ActivityIndicator size="large" color={COLORS.rdPrimary} />
                    </View>
                )}
                <View style={styles.styleToggle}>
                    <ActionButton label={toggleLabel} icon="layers-outline" tone="tonal" shape="pill" height={48} onPress={toggle} />
                </View>
                {/* Zoomed in on one farm: one tap back out to every farm (Figma redesign row 4) */}
                {selectedId && (
                    <View style={styles.showAll}>
                        <ActionButton
                            label="Show all farms"
                            icon="arrow-expand-all"
                            tone="tonal"
                            shape="pill"
                            height={48}
                            onPress={() => {
                                setSelectedId(null)
                                mapRef.current?.showAll()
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
