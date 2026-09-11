import { ScrollView, Text, View } from "react-native";
import ScreenHeader from "../../components/common/ScreenHeader";
import FarmCard from "../../components/map/FarmCard"
import { useNavigation } from "@react-navigation/native";


export default function FarmScreen() {

    return (
        <View>
            <ScreenHeader
                title="My Farms"
                left="none"
            >
            </ScreenHeader>

            <ScrollView>
                <FarmCard
                    name="Bukidnon Highland Farm"
                    address="Bukidnon, Mindanao"
                    treeCount={847}
                    areaHectares={4.2}
                    arabicaCount={610}
                    robustaCount={237}
                    onViewMap={onPressMap}
                    onEdit={onPressEdit}
                />
            </ScrollView>
        </View>
    )
}

function onPressMap() {
    
}

function onPressEdit() {

}