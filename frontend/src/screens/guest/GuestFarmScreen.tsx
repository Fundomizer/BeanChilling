import ActionButton from "@/components/common/ActionButton";
import AsyncState from "@/components/common/AsyncState";
import RoasterFarmCard from "@/components/farm/RoasterFarmCard";
import FarmsMapPreview from "@/components/roaster/FarmsMapPreview";
import { useBottomSafeSpace } from "@/hooks/useBottomSafeSpace";
import { useFarms } from "@/hooks/useFarms";
import { guestFarmListStyles as styles } from "@/styles/guest/guestStyles";
import { roasterStyles } from "@/styles/roaster/roasterStyles";
import { COLORS } from "@/styles/theme";
import { RootStackParams } from "@/types/navigationTypes";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Pressable, ScrollView, Text, View } from "react-native";

type GuestNav = StackNavigationProp<RootStackParams>;

/**
 * Coffee farms (Figma "Start · Coffee farms"): the screen the app opens on
 * when nobody is signed in. Roasters have no account; they browse every farm
 * read-only from here, and farm owners sign in from the header.
 */
export default function GuestFarmScreen() {
    const bottomSpace = useBottomSafeSpace()
    const { data: farms, loading, error, reload } = useFarms()
    const navigation = useNavigation<GuestNav>()

    return (
        <View style={roasterStyles.screen}>
            <View style={styles.header}>
                <View style={styles.headerRow}>
                    <Text style={styles.wordmark}>BeanChilling</Text>
                    <View>
                        <ActionButton
                            label="Farm owner sign in"
                            icon="login"
                            tone="brandOutline"
                            shape="pill"
                            height={48}
                            onPress={() => navigation.navigate('Auth')}
                        />
                    </View>
                </View>
                <Text style={styles.headline}>Coffee farms</Text>
                <Text style={roasterStyles.bodySecondary}>
                    See each farm's trees, varieties and harvests. No account needed.
                </Text>
            </View>

            <ScrollView contentContainerStyle={[styles.body, { paddingBottom: 16 + bottomSpace }]}>
                <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(farms)}>
                    <FarmsMapPreview farms={farms ?? []} onViewMap={() => navigation.navigate('GuestFarmsMap')} />

                    <Text style={styles.sectionTitle}>Farms</Text>
                    {(farms ?? []).length === 0 && (
                        <Text style={roasterStyles.bodySecondary}>No farms have been added yet.</Text>
                    )}
                    {(farms ?? []).map((farm) => (
                        <RoasterFarmCard
                            key={farm.id}
                            farm={farm}
                            onPress={() => navigation.navigate('GuestFarmDetails', { farmId: farm.id })}
                        />
                    ))}
                </AsyncState>

                <Pressable
                    onPress={() => navigation.navigate('GuestScanQr')}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.scanCard, pressed && styles.scanCardPressed]}
                >
                    <MaterialDesignIcons name="qrcode-scan" size={24} color={COLORS.rdPrimary} />
                    <View style={styles.scanText}>
                        <Text style={roasterStyles.titleSmall}>Scan a tree QR code</Text>
                        <Text style={roasterStyles.bodySecondary}>
                            Scan a tree's QR tag to see its variety, photos and location.
                        </Text>
                    </View>
                    <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />
                </Pressable>

                <Text style={styles.footnote}>Figures come from farm owners' records.</Text>
            </ScrollView>
        </View>
    )
}
