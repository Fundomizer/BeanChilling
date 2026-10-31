import ActionButton from "@/components/common/ActionButton";
import AsyncState from "@/components/common/AsyncState";
import RoasterFarmCard from "@/components/farm/RoasterFarmCard";
import FarmsMapPreview from "@/components/roaster/FarmsMapPreview";
import FarmFilterBar from "@/components/roaster/FarmFilterBar";
import CardGrid from "@/components/common/CardGrid";
import ActionBar from "@/components/common/ActionBar";
import { useBottomSafeSpace } from "@/hooks/useBottomSafeSpace";
import { useResource } from "@/hooks/useResource";
import { getPublicFarms } from "@/services/farms/getFarms";
import { filterFarms, FarmFilters, hasFilters, NO_FARM_FILTERS } from "@/utils/farmFilters";
import { guestFarmListStyles as styles } from "@/styles/guest/guestStyles";
import { roasterStyles } from "@/styles/roaster/roasterStyles";
import { RootStackParams } from "@/types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

type GuestNav = StackNavigationProp<RootStackParams>;

/**
 * Coffee farms (Figma "Start · Coffee farms"): the screen the app opens on
 * when nobody is signed in. Roasters have no account; they browse every farm
 * read-only from here, and farm owners sign in from the header.
 */
export default function GuestFarmScreen() {
    const bottomSpace = useBottomSafeSpace()
    const navigation = useNavigation<GuestNav>()
    const [filters, setFilters] = useState<FarmFilters>(NO_FARM_FILTERS)
    const [month, setMonth] = useState<number | null>(null)
    const fetchFarms = useCallback((signal?: AbortSignal) => getPublicFarms(month, signal), [month])
    const { data: farms, loading, error, reload } = useResource(fetchFarms, 'Could not load farms')
    const shown = filterFarms(farms ?? [], filters)
    const filtering = hasFilters(filters, month)

    return (
        <View style={roasterStyles.screen}>
            {/* Only the compact bar stays put; the headline scrolls away to give the list room */}
            <View style={styles.appBar}>
                <Text style={styles.wordmark}>BeanChilling</Text>
                <View>
                    <ActionButton
                        // Short, so it fits beside the wordmark; the sign-in screen says the rest
                        label="Owner sign in"
                        icon="login"
                        tone="brandOutline"
                        shape="pill"
                        height={40}
                        onPress={() => navigation.navigate('Auth')}
                    />
                </View>
            </View>

            {/* Child 1, the search and filters, sticks to the top while the farms scroll under it */}
            <ScrollView
                contentContainerStyle={styles.body}
                stickyHeaderIndices={[1]}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.intro}>
                    <Text style={styles.headline}>Coffee farms</Text>
                    <Text style={roasterStyles.bodySecondary}>
                        See each farm's trees, varieties and harvests. No account needed.
                    </Text>
                    <FarmsMapPreview farms={farms ?? []} onViewMap={() => navigation.navigate('GuestFarmsMap')} />
                </View>

                <View style={styles.stickyFilters}>
                    <Text style={styles.sectionTitle}>
                        {filtering ? `Farms · ${shown.length} of ${(farms ?? []).length}` : 'Farms'}
                    </Text>
                    <FarmFilterBar filters={filters} onChange={setFilters} month={month} onMonthChange={setMonth} />
                </View>

                <View style={styles.results}>
                    <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(farms)}>
                        {shown.length === 0 && (
                            <View style={styles.emptyResult}>
                                <Text style={roasterStyles.bodySecondary}>
                                    {filtering ? 'No farm matches these filters.' : 'No farms have been added yet.'}
                                </Text>
                                {filtering && (
                                    <Pressable
                                        onPress={() => {
                                            setFilters(NO_FARM_FILTERS)
                                            setMonth(null)
                                        }}
                                        accessibilityRole="button"
                                        hitSlop={8}
                                    >
                                        <Text style={styles.clearLink}>Clear filters</Text>
                                    </Pressable>
                                )}
                            </View>
                        )}
                        <CardGrid>
                            {shown.map((farm) => (
                                <RoasterFarmCard
                                    key={farm.id}
                                    farm={farm}
                                    onPress={() => navigation.navigate('GuestFarmDetails', { farmId: farm.id })}
                                />
                            ))}
                        </CardGrid>
                    </AsyncState>
                    <Text style={styles.footnote}>Figures come from farm owners' records.</Text>
                </View>
            </ScrollView>

            {/* Always in reach: the map of every farm, and scanning a tag, which is
                what a roaster on a farm visit came to do */}
            <ActionBar bottomSpace={bottomSpace}>
                <ActionButton
                    label="Map"
                    icon="map-outline"
                    tone="brandOutline"
                    shape="pill"
                    height={56}
                    onPress={() => navigation.navigate('GuestFarmsMap')}
                />
                <ActionButton
                    label="Scan QR tag"
                    icon="qrcode-scan"
                    tone="brand"
                    shape="pill"
                    height={56}
                    onPress={() => navigation.navigate('GuestScanQr')}
                />
            </ActionBar>
        </View>
    )
}
