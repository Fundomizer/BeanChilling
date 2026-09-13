import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { ScrollView, View } from "react-native";
import ScreenHeader from "../../components/common/ScreenHeader";
import FarmCard from "../../components/farm/FarmCard";
import { RootStackParams } from "../../types/navigationTypes";
import { Button } from "react-native-paper";

type FarmScreenNavProp = StackNavigationProp<RootStackParams>

export default function FarmScreen() {

    const navigation = useNavigation<FarmScreenNavProp>();

    function handleMapPress() {
        navigation.navigate('ViewMap')
    }

    function handleEditFarmPress() {
        navigation.navigate('EditFarm')
    }

    function handleAddFarmPress() {
        navigation.navigate('AddFarm')
    }

    return (
        <View>
            <ScreenHeader
                title="My Farms"
                left="none"
            >
            </ScreenHeader>

            <ScrollView>
                <FarmCard
                    // TODO this should be dynamic not hard coded
                    // A farm card will be generated for each farm
                    // But since there is no backend functionality for that yet, keep it hard code

                    name="Bukidnon Highland Farm"
                    address="Bukidnon, Mindanao"
                    treeCount={847}
                    areaHectares={4.2} // TODO this might not be possible to calculate 
                    arabicaCount={610}
                    robustaCount={237}
                    onViewMap={handleMapPress}
                    onEdit={handleEditFarmPress}
                />
            </ScrollView>
            <Button onPress={handleAddFarmPress}>+</Button>
        </View>
    )
}