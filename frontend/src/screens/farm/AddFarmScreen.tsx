import { View } from "react-native";
import { Text } from "react-native-paper";
import ScreenHeader from "../../components/common/ScreenHeader";
import { useNavigation } from "@react-navigation/native";

export default function AddFarmScreen() {
    const navigation = useNavigation()
    return (
        <View>
            <ScreenHeader
                title="Edit Farm"
                left="back"
                onLeftPress={() => navigation.goBack()}
            ></ScreenHeader>
            <Text>Add farm here</Text>
        </View>
    )
}