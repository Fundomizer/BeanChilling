import { View } from "react-native";
import Map from "../../components/farm/Map";
import { MapStyle } from "../../types/GISTypes";
import { useState } from "react";
import { getMapStyles } from "../../services/gis/getMapStyles";
import ScreenHeader from "../../components/common/ScreenHeader";
import { useNavigation } from "@react-navigation/native";

export default function ChooseLocationScreen() {

    const navigation = useNavigation()

    const mapStyles = getMapStyles()
    const [mapStyle, setMapStyle] = useState<MapStyle>(mapStyles[0]);

    return (
        <View>
            <ScreenHeader
                title={"Choose location"}
                left="back"
                onLeftPress={() => navigation.goBack()}
            />


            <Map
                mapStyle={mapStyle!}
            ></Map>
        </View>
    )
}