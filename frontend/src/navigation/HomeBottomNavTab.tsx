
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AppTabBar from '../components/navigation/AppTabBar';
import DrawerProvider from '../components/navigation/DrawerProvider';
import DashboardScreen from '../screens/home/DashboardScreen';
import MapScreen from '../screens/home/MapScreen';
import FarmScreen from '../screens/home/FarmScreen';
import ProfileScreen from '../screens/home/ProfileScreen';

const Tab = createBottomTabNavigator()

/**
 * Bottom navigation for the signed-in app.
 *
 * The tab set matches the Figma designs (frame 501:37 and the ~43 other farmer
 * frames): Home, Maps, Farm, Profile.
 *
 * Wrapped in DrawerProvider because the designs draw the navigation drawer over
 * several screens - Home, Server SysAd and others - not just the dashboard, and
 * 17 frames carry a menu button in their header.
 */
export default function HomeBottomTabNav() {
    return (
        <DrawerProvider>
            <Tab.Navigator
                /* React Navigation invokes `tabBar` as a render function, so AppTabBar
                   must be rendered as an element here. Passing the reference directly
                   calls it as a plain function and its hooks throw "Invalid hook call". */
                // eslint-disable-next-line react/no-unstable-nested-components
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
        </DrawerProvider>
    )
}
