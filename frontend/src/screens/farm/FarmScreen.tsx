import { useIsFocused, useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { ScrollView, View } from "react-native";
import ScreenHeader from "../../components/common/ScreenHeader";
import FarmCard from "../../components/farm/FarmCard";
import { RootStackParams } from "../../types/navigationTypes";
import { Button } from "react-native-paper";

import { Farm } from "../../types/gisTypes";
import { getFarms } from "../../services/gis/getFarm";

type FarmScreenNavProp = StackNavigationProp<RootStackParams>

export default function FarmScreen() {

    const navigation = useNavigation<FarmScreenNavProp>();
    const farms = getFarms();

    function handleViewMapPress(farm: Farm) {
        navigation.navigate('ViewMap', { farm })
    }

    function handleEditFarmPress(farm: Farm) {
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
                {
                    farms && farms.map((farm) => {
                        return (
                            <FarmCard
                                key={farm.id}
                                name={farm.name}
                                address={farm.address}
                                treeCount={farm.treeCount}
                                areaHectares={farm.areaHectares}
                                arabicaCount={farm.arabicaCount}
                                robustaCount={farm.robustaCount}
                                onViewMap={() => handleViewMapPress(farm)}
                                onEdit={() => handleEditFarmPress(farm)}
                            />
                        )
                    })
                }

            </ScrollView>
            <Button onPress={handleAddFarmPress}>+</Button>
        </View>
    )
}