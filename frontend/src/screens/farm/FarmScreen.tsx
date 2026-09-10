import { Text, View } from "react-native";
import ScreenHeader from "../../components/common/ScreenHeader";

export default function FarmScreen() {
    return (
        <View>
            <ScreenHeader
                title="My Farms"
                left="none"
            >

            </ScreenHeader>
            <Text>Welcome to the Farm screen</Text>
        </View>
    )
}
