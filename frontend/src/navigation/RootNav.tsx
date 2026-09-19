import { useEffect, useState } from "react";
import { createStackNavigator } from "@react-navigation/stack";
import AuthStackNav from "./AuthStackNav";
import HomeBottomTabNav from "./HomeBottomNavTab";
import ActivityLogScreen from "../screens/home/ActivityLogScreen";
import SettingsScreen from "../screens/home/SettingsScreen";
import EditInformationScreen from "../screens/home/EditInformationScreen";
import FarmFormScreen from "../screens/home/FarmFormScreen";
import HarvestingScreen from "../screens/home/HarvestingScreen";
import HarvestFormScreen from "../screens/home/HarvestFormScreen";
import MapScreen from "../screens/farm/MapScreen";
import TreeDetailsScreen from "../screens/farm/TreeDetailsScreen";
import { RootStackParams } from "../types/navigationTypes";
import { restoreSession } from "../services/auth/session";

const Stack = createStackNavigator<RootStackParams>();

export default function RootNav() {
    // Checks for a "Remember me" session before the navigator ever mounts,
    // so a returning user lands on Home instead of Login. null means the
    // check hasn't resolved yet -- nothing renders during that instant
    // rather than flashing the Auth stack first.
    const [initialRoute, setInitialRoute] = useState<'Auth' | 'Home' | null>(null)

    useEffect(() => {
        restoreSession().then((found) => setInitialRoute(found ? 'Home' : 'Auth'))
    }, [])

    if (initialRoute === null) return null

    return (
        <Stack.Navigator initialRouteName={initialRoute} screenOptions={{
            header: () => null // Removes the header
        }}>
            <Stack.Screen name="Auth" component={AuthStackNav}></Stack.Screen>
            <Stack.Screen name="Home" component={HomeBottomTabNav}></Stack.Screen>
            {/* Sits above the tab navigator: the designs show it full screen,
                covering the tab bar, with a back chevron rather than tabs. */}
            <Stack.Screen name="ActivityLogs" component={ActivityLogScreen}></Stack.Screen>
            <Stack.Screen name="Settings" component={SettingsScreen}></Stack.Screen>
            <Stack.Screen name="EditInformation" component={EditInformationScreen}></Stack.Screen>
            <Stack.Screen name="FarmForm" component={FarmFormScreen}></Stack.Screen>
            <Stack.Screen name="HarvestRecords" component={HarvestingScreen}></Stack.Screen>
            <Stack.Screen name="HarvestForm" component={HarvestFormScreen}></Stack.Screen>

            {/* The map lost its tab in the redesign: a farm card opens it with
                that farm's id, and its tree markers lead on to TreeDetails. */}
            <Stack.Screen name="ViewMap" component={MapScreen}></Stack.Screen>
            <Stack.Screen name="TreeDetails" component={TreeDetailsScreen}></Stack.Screen>
        </Stack.Navigator>
    )
}
