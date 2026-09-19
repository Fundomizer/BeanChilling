import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Snackbar } from "react-native-paper";
import ScreenHeader from "../../components/common/ScreenHeader";
import AddTreeSheet from "../../components/farm/AddTreeSheet";
import FarmMapFooter from "../../components/farm/FarmMapFooter";
import Map from "../../components/farm/Map";
import MapFabMenu from "../../components/farm/MapFabMenu";
import { useFarm } from "../../hooks/useFarm";
import { useMapStyle } from "../../hooks/useMapStyle";
import { getCoffeeMarkers } from "../../services/gis/getCoffeeMarkers";
import { mapScreenStyles } from "../../styles/farm/mapScreenStyle";
import { COLORS } from "../../styles/theme";
import { CoffeeTree } from "../../types/GISTypes";
import { RootStackParams } from "../../types/navigationTypes";


type MapScreenNavigationProp = StackNavigationProp<RootStackParams, 'ViewMap'>;

export type OtherTreeDetails = {
    coffeeType: CoffeeTree['coffeeType'],
    name: string,
    datePlanted: Date,
}

/**
 * MapScreen orchestrates the map view, edit tools, and annotation workflow.
 * It manages state for map styles, edit/annotate modes, and annotation storage.
 */
export default function MapScreen() {

    const navigation = useNavigation<MapScreenNavigationProp>()
    const route = useRoute<RouteProp<RootStackParams, 'ViewMap'>>();
    const { farmId } = route.params
    
    const { data: farm } = useFarm(farmId)
    const gisFarm = getCoffeeMarkers(farmId)

    const { mapStyle, cycleStyle } = useMapStyle()

    // Editing
    const [coffeeMarkers, setCoffeeMarkers] = useState<CoffeeTree[]>(gisFarm)

    // Manual geotagging flow
    const [geotagMode, setGeotagMode] = useState<boolean>(false)
    const [pendingCoords, setPendingCoords] = useState<[number, number] | null>(null)
    const [addTreeSheetVisible, setAddTreeSheetVisible] = useState<boolean>(false)



    function handleManualGeotagPress() {
        setGeotagMode(true)
    }

    function handleCancelManualGeotagPress() {
        setGeotagMode(false)
    }

    function handleGeotagMapPress(event: any) {
        if (!geotagMode) return;

        const { geometry } = event
        setPendingCoords([geometry.coordinates[0], geometry.coordinates[1]])
        setGeotagMode(false)
        setAddTreeSheetVisible(true)
    }

    function handleCancelAddTree() {


        setPendingCoords(null);
        setAddTreeSheetVisible(false);
    }

    function handleSaveTree(details: OtherTreeDetails) {
        if (!pendingCoords || !farm) return;

        const newTree: CoffeeTree = {
            id: Date.now(),
            coordinates: pendingCoords,
            name: details.name || (details.coffeeType === 'arabica' ? 'Arabica' : 'Robusta'),
            coffeeType: details.coffeeType,
            farm: farm.name,
            datePlanted: details.datePlanted,
            dateDocumented: new Date(details.datePlanted),
            treeAge: '0 months',
            healthStatus: 'unknown',
            qrCode: `TREE-${Date.now()}`,
            farmId: farm.id
        };

        setCoffeeMarkers([...coffeeMarkers, newTree]);
        setPendingCoords(null);
        setAddTreeSheetVisible(false);
    }

    function handleTreePress(tree: CoffeeTree) {
        navigation.navigate('TreeDetails', { tree });
    }

    return (
        <View style={mapScreenStyles.parentView}>

            <ScreenHeader
                title={farm?.name ?? 'Farm'}
                left="back"
                onLeftPress={() => navigation.goBack()}
            />

            <Map
                mapStyle={mapStyle}
                coffeeMarkers={coffeeMarkers}
                onPinPress={handleTreePress}
                onMapPress={handleGeotagMapPress}
            />

            <View style={mapScreenStyles.menu}>
                <Pressable onPress={cycleStyle} style={mapScreenStyles.styleButton}>
                    <Text style={mapScreenStyles.styleButtonLabel}>{mapStyle.name}</Text>
                </Pressable>
            </View>
            {!geotagMode && !addTreeSheetVisible &&
                (<MapFabMenu
                    onManualGeotag={handleManualGeotagPress}
                    // The scanner lives on its own tab, so hand off to it
                    onScanLeaf={() => navigation.navigate('Home', { screen: 'Scanner' })}
                />)}

            <View>
                <FarmMapFooter
                    treeCount={Number(farm?.treeCount) || 0}
                    arabicaCount={Number(farm?.arabicaCount) || 0}
                    robustaCount={Number(farm?.robustaCount) || 0}
                ></FarmMapFooter>
            </View>

            <Snackbar
                visible={geotagMode}
                onDismiss={handleCancelManualGeotagPress}
                duration={Snackbar.DURATION_MEDIUM}
                style={mapScreenStyles.geotagToast}
                action={{
                    label: 'Cancel',
                    onPress: handleCancelManualGeotagPress,
                    textColor: COLORS.onTabBar,
                }}
            >
                Tap on the map to place a tree marker
            </Snackbar>

            <AddTreeSheet
                visible={addTreeSheetVisible}
                coordinates={pendingCoords}
                onSave={handleSaveTree}
                onCancel={handleCancelAddTree}
            />

        </View>
    )
}
