
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import AppTabBar from '../components/navigation/AppTabBar'
import DashboardScreen from '../screens/home/DashboardScreen'
import MapScreen from '../screens/home/MapScreen'
import FarmScreen from '../screens/home/FarmScreen'
import ProfileScreen from '../screens/home/ProfileScreen'

const Tab = createBottomTabNavigator()

/**
 * Bottom navigation for the signed-in app.
 *
 * The tab set matches the Figma designs (frame 501:37 and the ~43 other farmer
 * frames): Home, Maps, Farm, Profile. ScanScreen and SettingsScreen still exist
 * in the codebase but are no longer reachable from this bar - the QR scanner tab
 * belonged to the earlier 390x844 design generation.
 */
export default function HomeBottomTabNav() {
    return (
        <Tab.Navigator
            // eslint-disable-next-line react/no-unstable-nested-components -- React Navigation
            // invokes `tabBar` as a render function, so AppTabBar must be rendered as an
            // element here. Passing the reference directly calls it as a plain function and
            // its hooks throw "Invalid hook call".
            tabBar={props => <AppTabBar {...props} />}
            screenOptions={{
                // Each screen supplies its own ScreenHeader, matching the designs
                headerShown: false,
            }}>
            <Tab.Screen name='Home' component={DashboardScreen} />
            <Tab.Screen name='Maps' component={MapScreen} />
            <Tab.Screen name='Farm' component={FarmScreen} />
            <Tab.Screen name='Profile' component={ProfileScreen} />
        </Tab.Navigator>
    )
}
