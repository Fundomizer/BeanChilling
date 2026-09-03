
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import DashboardScreen from '../screens/home/DashboardScreen'
import MapScreen from '../screens/home/MapScreen'
import ScanScreen from '../screens/home/ScanScreen'
import SettingsScreen from '../screens/home/SettingsScreen'

const Tab = createBottomTabNavigator()

export default function HomeBottomTabNav() {
    return (

        <Tab.Navigator>
            <Tab.Screen name='Home' component={DashboardScreen}></Tab.Screen>
            <Tab.Screen name='Map' component={MapScreen}></Tab.Screen>
            <Tab.Screen name="Scan" component={ScanScreen}></Tab.Screen>
            <Tab.Screen name="Settings" component={SettingsScreen}></Tab.Screen>
        </Tab.Navigator>

    )
}