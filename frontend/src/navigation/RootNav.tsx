import { createStackNavigator } from "@react-navigation/stack";
import AuthStackNav from "./AuthStackNav";
import HomeBottomTabNav from "./HomeBottomNavTab";
import NotificationScreen from "../screens/home/NotificationScreen";
import ActivityLogScreen from "../screens/home/ActivityLogScreen";
import SettingsScreen from "../screens/home/SettingsScreen";
import EditInformationScreen from "../screens/home/EditInformationScreen";
import { RootStackParams } from "../types/navigationTypes";
import AddFarmScreen from "../screens/farm/AddFarmScreen";
import EditFarmScreen from "../screens/farm/EditFarmScreen";
import MapScreen from "../screens/farm/MapScreen";
import TreeDetailsScreen from "../screens/farm/TreeDetailsScreen";

const Stack = createStackNavigator<RootStackParams>();

export default function RootNav() {
    return (
        <Stack.Navigator screenOptions={{
            header: () => null // Removes the header
        }}>
            <Stack.Screen name="Auth" component={AuthStackNav}></Stack.Screen>
            <Stack.Screen name="Home" component={HomeBottomTabNav}></Stack.Screen>
            {/* Sits above the tab navigator: the designs show it full screen,
                covering the tab bar, with a back chevron rather than tabs. */}
            <Stack.Screen name="Notifications" component={NotificationScreen}></Stack.Screen>
            <Stack.Screen name="ActivityLogs" component={ActivityLogScreen}></Stack.Screen>
            <Stack.Screen name="Settings" component={SettingsScreen}></Stack.Screen>
            <Stack.Screen name="EditInformation" component={EditInformationScreen}></Stack.Screen>

            {/* Farm screens */}
            <Stack.Screen name="AddFarm" component={AddFarmScreen}></Stack.Screen>
            <Stack.Screen name="EditFarm" component={EditFarmScreen}></Stack.Screen>
            <Stack.Screen name="ViewMap" component={MapScreen}></Stack.Screen>
            <Stack.Screen name="TreeDetails" component={TreeDetailsScreen}></Stack.Screen>
        </Stack.Navigator>
    )
}
