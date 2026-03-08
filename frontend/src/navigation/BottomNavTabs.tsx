import { Text, View, Image } from "react-native"
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import DashboardScreen from "../screens/DashboardScreen";
import ScanScreen from "../screens/ScanScreen";
import SettingsScreen from "../screens/SettingsScreen";


const Tab = createBottomTabNavigator()

export default function BottomNavTabs() {
    return (
        <NavigationContainer>
            <Tab.Navigator>
                <Tab.Screen name="Home" component={DashboardScreen}></Tab.Screen>
                <Tab.Screen name="Scan" component={ScanScreen}></Tab.Screen>
                <Tab.Screen name="Settings" component={SettingsScreen}></Tab.Screen>
            </Tab.Navigator>
        </NavigationContainer>
    )
}