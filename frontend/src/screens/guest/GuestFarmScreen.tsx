import ActionButton from "@/components/common/ActionButton";
import ListScreen from "@/components/common/ListScreen";
import FarmCard from "@/components/farm/FarmCard";
import { useBottomSafeSpace } from "@/hooks/useBottomSafeSpace";
import { useFarms } from "@/hooks/useFarms";
import { farmScreenStyles } from "@/styles/farm/farmScreenStyle";
import { Farm } from "@/types/FarmTypes";
import { RootStackParams } from "@/types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Pressable, View } from "react-native";

type GuestNav = StackNavigationProp<RootStackParams>;

export default function GuestFarmScreen() {
    const paddingBottom = useBottomSafeSpace()
    const { data, loading, error, reload } = useFarms()
    const navigation = useNavigation<GuestNav>()


    return (
        <View style={[farmScreenStyles.root, { paddingBottom: paddingBottom }]}>
            <ListScreen<Farm>
                title="Discover farms"
                items={data}
                loading={loading}
                keyExtractor={(item) => item.id}
                error={error}
                onRetry={reload}
                contentInset="inset"
                left="none"
                align="left"
                headerRight={
                    <ActionButton
                        label="Sign out"
                        tone="outline"
                        icon="logout"
                        onPress={() => navigation.goBack()}
                    />
                }
                renderItem={(item) => {
                    return (
                        <Pressable onPress={() => navigation.navigate('GuestFarmDetails', { farmId: item.id })}>
                            <FarmCard
                                farm={item}
                                hideButtons={true}
                                onViewMap={() => null}
                            ></FarmCard>
                        </Pressable>
                    )
                }}
            ></ListScreen>
        </View>
    )
}