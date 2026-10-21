import { useEffect, useState } from "react";
import { createStackNavigator } from "@react-navigation/stack";
import AuthStackNav from "./AuthStackNav";
import HomeBottomTabNav from "./HomeBottomNavTab";
import ActivityLogScreen from "../screens/home/ActivityLogScreen";
import NotificationsScreen from "../screens/home/NotificationsScreen";
import SettingsScreen from "../screens/home/SettingsScreen";
import EditInformationScreen from "../screens/home/EditInformationScreen";
import ChangePasswordScreen from "../screens/home/ChangePasswordScreen";
import HelpSupportScreen from "../screens/home/HelpSupportScreen";
import ServerConnectionScreen from "../screens/home/ServerConnectionScreen";
import FarmFormScreen from "../screens/farm/FarmFormScreen";
import FarmScreen from "../screens/farm/FarmScreen";
import HarvestingScreen from "../screens/home/HarvestingScreen";
import HarvestFormScreen from "../screens/home/HarvestFormScreen";
import MapScreen from "../screens/farm/MapScreen";
import TreeDetailsScreen from "../screens/farm/TreeDetailsScreen";
import ScanQrScreen from "../screens/farm/ScanQrScreen";
import PendingChangesScreen from "../screens/home/PendingChangesScreen";
import TreeFormScreen from "../screens/farm/TreeFormScreen";
import { RootStackParams } from "../types/navigationTypes";
import ChooseLocationScreen from "../screens/farm/ChooseLocationScreen";
import { restoreSession, setSessionExpiredHandler } from "../services/auth/session";
import { restoreApiBaseOverride } from "../services/apiBaseOverride";
import { learnServerId, restoreKnownServerId } from "../services/serverIdentity";
import { retryPreferredBase } from "../services/apiClient";
import { startOutboxSync } from "../services/offline/sync";
import { navigationRef } from "./navigationRef";

const Stack = createStackNavigator<RootStackParams>();

export default function RootNav() {
    // Checks for a "Remember me" session before the navigator ever mounts,
    // so a returning user lands on Home instead of Login. null means the
    // check hasn't resolved yet -- nothing renders during that instant
    // rather than flashing the Auth stack first.
    const [initialRoute, setInitialRoute] = useState<'Auth' | 'Home' | null>(null)

    useEffect(() => {
        // The saved server-URL override (if any) needs to be in memory before
        // restoreSession's own network calls (token refresh) or anything else
        // has a chance to fire, so it's applied first.
        restoreApiBaseOverride()
            .then(() => restoreKnownServerId())
            .then(() => retryPreferredBase())
            // Remember which server this is, in the background, so a later
            // address change can be checked against it
            .then(() => { learnServerId() })
            .then(() => restoreSession())
            .then((found) => {
                // Changes saved offline in an earlier run upload as soon as they can
                if (found) startOutboxSync()
                setInitialRoute(found ? 'Home' : 'Auth')
            })
    }, [])

    // When a request finds the session can't be refreshed any more, the user
    // has to sign in again -- send them there from wherever they are.
    useEffect(() => {
        setSessionExpiredHandler(() => {
            if (navigationRef.isReady()) navigationRef.reset({ index: 0, routes: [{ name: 'Auth' }] })
        })
        return () => setSessionExpiredHandler(null)
    }, [])

    if (initialRoute === null) return null

    return (
        <Stack.Navigator initialRouteName={initialRoute} screenOptions={{
            header: () => null // Removes the header
        }}>
            {/* Main Navigation */}
            <Stack.Screen name="Auth" component={AuthStackNav}></Stack.Screen>
            <Stack.Screen name="Home" component={HomeBottomTabNav}></Stack.Screen>
            
            {/* Guest/Roaster Navigation */}
            <Stack.Screen name="GuestFarms" component={FarmScreen}></Stack.Screen>

            {/* Farmer Navigation */}
            <Stack.Screen name="ActivityLogs" component={ActivityLogScreen}></Stack.Screen>
            <Stack.Screen name="Notifications" component={NotificationsScreen}></Stack.Screen>
            <Stack.Screen name="Settings" component={SettingsScreen}></Stack.Screen>
            <Stack.Screen name="EditInformation" component={EditInformationScreen}></Stack.Screen>
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen}></Stack.Screen>
            <Stack.Screen name="HelpSupport" component={HelpSupportScreen}></Stack.Screen>
            <Stack.Screen name="ServerConnection" component={ServerConnectionScreen}></Stack.Screen>
            <Stack.Screen name="HarvestRecords" component={HarvestingScreen}></Stack.Screen>
            <Stack.Screen name="HarvestForm" component={HarvestFormScreen}></Stack.Screen>
            <Stack.Screen name="FarmForm" component={FarmFormScreen}></Stack.Screen>
            <Stack.Screen name="ViewMap" component={MapScreen}></Stack.Screen>
            <Stack.Screen name="TreeDetails" component={TreeDetailsScreen}></Stack.Screen>
            <Stack.Screen name="ScanQr" component={ScanQrScreen}></Stack.Screen>
            <Stack.Screen name="PendingChanges" component={PendingChangesScreen}></Stack.Screen>
            <Stack.Screen name="TreeForm" component={TreeFormScreen}></Stack.Screen>
            <Stack.Screen name="ChooseLocation" component={ChooseLocationScreen}></Stack.Screen>
        </Stack.Navigator>
    )
}
