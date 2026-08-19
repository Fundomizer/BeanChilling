
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { NavigationContainer } from '@react-navigation/native'
import DashboardScreen from '../screens/home/DashboardScreen'
import ScanScreen from '../screens/home/ScanScreen'
import SettingsScreen from '../screens/home/SettingsScreen'
import MapScreen from '../screens/home/MapScreen'

const Tab = createBottomTabNavigator()

export default function HomeBottomTabNav() {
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