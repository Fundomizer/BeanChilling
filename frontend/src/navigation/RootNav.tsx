import { createStackNavigator } from "@react-navigation/stack";
import AuthStackNav from "./AuthStackNav";
import HomeBottomTabNav from "./HomeBottomNavTab";
import ActivityLogScreen from "../screens/home/ActivityLogScreen";
import SettingsScreen from "../screens/home/SettingsScreen";
import EditInformationScreen from "../screens/home/EditInformationScreen";
import FarmFormScreen from "../screens/farm/FarmFormScreen";
import HarvestingScreen from "../screens/home/HarvestingScreen";
import HarvestFormScreen from "../screens/home/HarvestFormScreen";
import MapScreen from "../screens/farm/MapScreen";
import TreeDetailsScreen from "../screens/farm/TreeDetailsScreen";
import { RootStackParams } from "../types/navigationTypes";
import ChooseLocationScreen from "../screens/farm/ChooseLocationScreen";

const Stack = createStackNavigator<RootStackParams>();

export default function RootNav() {
    return (
        <Stack.Navigator screenOptions={{
            header: () => null // Removes the header
        }}>
            <Stack.Screen name="Auth" component={AuthStackNav}></Stack.Screen>
            <Stack.Screen name="Home" component={HomeBottomTabNav}></Stack.Screen>
        
            <Stack.Screen name="ActivityLogs" component={ActivityLogScreen}></Stack.Screen>
            <Stack.Screen name="Settings" component={SettingsScreen}></Stack.Screen>
            <Stack.Screen name="EditInformation" component={EditInformationScreen}></Stack.Screen>
        
            <Stack.Screen name="HarvestRecords" component={HarvestingScreen}></Stack.Screen>
            <Stack.Screen name="HarvestForm" component={HarvestFormScreen}></Stack.Screen>
        
            <Stack.Screen name="FarmForm" component={FarmFormScreen}></Stack.Screen>
            <Stack.Screen name="ViewMap" component={MapScreen}></Stack.Screen>
            <Stack.Screen name="TreeDetails" component={TreeDetailsScreen}></Stack.Screen>
            <Stack.Screen name="ChooseLocation" component={ChooseLocationScreen}></Stack.Screen>
        </Stack.Navigator>
    )
}
