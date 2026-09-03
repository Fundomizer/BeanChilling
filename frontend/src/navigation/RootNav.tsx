import { createStackNavigator } from "@react-navigation/stack";
import AuthStackNav from "./AuthStackNav";
import HomeBottomTabNav from "./HomeBottomNavTab";
import NotificationScreen from "../screens/home/NotificationScreen";
import { RootStackParams } from "../types/navigationTypes";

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
        </Stack.Navigator>
    )
}
