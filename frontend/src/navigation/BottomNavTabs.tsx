
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { NavigationContainer } from '@react-navigation/native'
import DashboardScreen from '../screens/DashboardScreen'
import ScanScreen from '../screens/ScanScreen'
import SettingsScreen from '../screens/SettingsScreen'
import MapScreen from '../screens/MapScreen'

const Tab = createBottomTabNavigator()

export default function BottomNavTabs() {
    return (
        <NavigationContainer>
            <Tab.Navigator>
                <Tab.Screen name='Home' component={DashboardScreen}></Tab.Screen>
                <Tab.Screen name='Map' component={MapScreen}></Tab.Screen>
                <Tab.Screen name="Scan" component={ScanScreen}></Tab.Screen>
                <Tab.Screen name="Settings" component={SettingsScreen}></Tab.Screen>
            </Tab.Navigator>
        </NavigationContainer>
    )
}