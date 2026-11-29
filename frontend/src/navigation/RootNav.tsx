import GuestFarmScreen from "@/screens/guest/GuestFarmScreen";
import { createStackNavigator } from "@react-navigation/stack";
import { stackMotion } from './motion';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useEffect, useState } from "react";
import ChooseLocationScreen from "../screens/farm/ChooseLocationScreen";
import FarmFormScreen from "../screens/farm/FarmFormScreen";
import MapScreen from "../screens/farm/MapScreen";
import ScanQrScreen from "../screens/farm/ScanQrScreen";
import TreeDetailsScreen from "../screens/farm/TreeDetailsScreen";
import TreesToConfirmScreen from "../screens/farm/TreesToConfirmScreen";
import TreeFormScreen from "../screens/farm/TreeFormScreen";
import ActivityLogScreen from "../screens/home/ActivityLogScreen";
import ChangePasswordScreen from "../screens/home/ChangePasswordScreen";
import DeleteAccountScreen from "../screens/home/DeleteAccountScreen";
import EditInformationScreen from "../screens/home/EditInformationScreen";
import HarvestFormScreen from "../screens/home/HarvestFormScreen";
import HarvestingScreen from "../screens/home/HarvestingScreen";
import PendingChangesScreen from "../screens/home/PendingChangesScreen";
import ServerConnectionScreen from "../screens/home/ServerConnectionScreen";
import SettingsScreen from "../screens/home/SettingsScreen";
import { restoreApiBaseOverride } from "../services/apiBaseOverride";
import { retryPreferredBase } from "../services/apiClient";
import { restoreSession, setSessionExpiredHandler } from "../services/auth/session";
import { startOutboxSync } from "../services/offline/sync";
import { learnServerId, restoreKnownServerId } from "../services/serverIdentity";
import { RootStackParams } from "../types/navigationTypes";
import AuthStackNav from "./AuthStackNav";
import HomeBottomTabNav from "./HomeBottomNavTab";
import { navigationRef } from "./navigationRef";
import GuestFarmDetailsScreen from "@/screens/guest/GuestFarmDetailsScreen";
import FarmDetailsScreen from "../screens/home/FarmDetailsScreen";
import HowEstimatedScreen from "../screens/farm/HowEstimatedScreen";
import GuestFarmsMapScreen from "@/screens/guest/GuestFarmsMapScreen";
import GuestMapScreen from "@/screens/guest/GuestMapScreen";
import GuestTreeDetailsScreen from "@/screens/guest/GuestTreeDetailsScreen";
import GuestScanQrScreen from "@/screens/guest/GuestScanQrScreen";
import AddTreeScreen from "@/screens/farm/AddTreeScreen";
import FarmSetupScreen from "@/screens/farm/FarmSetupScreen";

const Stack = createStackNavigator<RootStackParams>();

export default function RootNav() {
    // Checks for a "Remember me" session before the navigator ever mounts,
    // so a returning owner lands on Home. Without one the app opens on Coffee
    // farms: roasters have no account, and owners sign in from its header.
    // null means the check hasn't resolved yet -- nothing renders during that
    // instant rather than flashing the farm list first.
    const [initialRoute, setInitialRoute] = useState<'GuestFarms' | 'Home' | null>(null)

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
                setInitialRoute(found ? 'Home' : 'GuestFarms')
            })
    }, [])

    // When a request finds the session can't be refreshed any more, the user
    // has to sign in again -- send them there from wherever they are.
    useEffect(() => {
        setSessionExpiredHandler(() => {
            // Sign-in sits on top of Coffee farms, so Back leads to the start screen
            if (navigationRef.isReady()) {
                navigationRef.reset({ index: 1, routes: [{ name: 'GuestFarms' }, { name: 'Auth' }] })
            }
        })
        return () => setSessionExpiredHandler(null)
    }, [])

    const reducedMotion = useReducedMotion()
    if (initialRoute === null) return null

    return (
        <Stack.Navigator initialRouteName={initialRoute} screenOptions={({ route }) => ({
            header: () => null, // Removes the header
            ...stackMotion(route.name, reducedMotion),
        })}>
            {/* Main Navigation */}
            <Stack.Screen name="Auth" component={AuthStackNav}></Stack.Screen>
            <Stack.Screen name="Home" component={HomeBottomTabNav}></Stack.Screen>

            {/* Guest/Roaster Navigation.
                Note, in case your AI overwrites this or it needs context.
                The component is originally FarmScreen, which can be used for both 'Guest' and 'Farm Owner'.
                But I separated it so that the screens won't be tightly coupled later on.
             */}
            <Stack.Screen name="GuestFarms" component={GuestFarmScreen}></Stack.Screen>
            <Stack.Screen name="GuestFarmDetails" component={GuestFarmDetailsScreen}></Stack.Screen>
            <Stack.Screen name="GuestFarmsMap" component={GuestFarmsMapScreen}></Stack.Screen>
            <Stack.Screen name="GuestMap" component={GuestMapScreen}></Stack.Screen>
            <Stack.Screen name="GuestTreeDetails" component={GuestTreeDetailsScreen}></Stack.Screen>
            <Stack.Screen name="GuestScanQr" component={GuestScanQrScreen}></Stack.Screen>
            <Stack.Screen name="HowEstimated" component={HowEstimatedScreen}></Stack.Screen>

            {/* Farmer Navigation */}
            <Stack.Screen name="ActivityLogs" component={ActivityLogScreen}></Stack.Screen>
            <Stack.Screen name="Settings" component={SettingsScreen}></Stack.Screen>
            <Stack.Screen name="EditInformation" component={EditInformationScreen}></Stack.Screen>
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen}></Stack.Screen>
            <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen}></Stack.Screen>
            <Stack.Screen name="ServerConnection" component={ServerConnectionScreen}></Stack.Screen>
            <Stack.Screen name="HarvestRecords" component={HarvestingScreen}></Stack.Screen>
            <Stack.Screen name="HarvestForm" component={HarvestFormScreen}></Stack.Screen>
            <Stack.Screen name="FarmDetails" component={FarmDetailsScreen}></Stack.Screen>
            <Stack.Screen name="FarmForm" component={FarmFormScreen}></Stack.Screen>
            <Stack.Screen name="ViewMap" component={MapScreen}></Stack.Screen>
            <Stack.Screen name="TreeDetails" component={TreeDetailsScreen}></Stack.Screen>
            <Stack.Screen name="TreesToConfirm" component={TreesToConfirmScreen}></Stack.Screen>
            <Stack.Screen name="ScanQr" component={ScanQrScreen}></Stack.Screen>
            <Stack.Screen name="PendingChanges" component={PendingChangesScreen}></Stack.Screen>
            <Stack.Screen name="TreeForm" component={TreeFormScreen}></Stack.Screen>
            <Stack.Screen name="ChooseLocation" component={ChooseLocationScreen}></Stack.Screen>
            <Stack.Screen name="AddTree" component={AddTreeScreen}></Stack.Screen>
            <Stack.Screen name="FarmSetup" component={FarmSetupScreen}></Stack.Screen>
        </Stack.Navigator>
    )
}
