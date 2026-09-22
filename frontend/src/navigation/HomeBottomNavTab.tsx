import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AppTabBar from '../components/navigation/AppTabBar';
import DrawerProvider from '../components/navigation/DrawerProvider';
import DashboardScreen from '../screens/home/DashboardScreen';
import FarmScreen from '../screens/farm/FarmScreen';
import ScannerScreen from '../screens/home/ScannerScreen';
import FarmOverviewScreen from '../screens/home/FarmOverviewScreen';
import ProfileScreen from '../screens/home/ProfileScreen';
import { isFarmOwner } from '../services/auth/session';
import { HomeTabParams } from '../types/navigationTypes';

const Tab = createBottomTabNavigator<HomeTabParams>()

/**
 * Bottom navigation for the signed-in app.
 *
 * Five tabs for a farm owner, matching the redesign: Home, Farms, Scanner, Harvest,
 * Profile. Roasters get the same minus Scanner.
 * The map lost its tab and is reached from My Farm instead.
 *
 * Wrapped in DrawerProvider because the drawer is drawn over several screens,
 * not just one.
 */
export default function HomeBottomTabNav() {
    // Classifying a leaf is part of documenting a tree, which only owners do
    const showScanner = isFarmOwner()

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
                <Tab.Screen name='Farms' component={FarmScreen} />
                {showScanner && <Tab.Screen name='Scanner' component={ScannerScreen} />}
                <Tab.Screen name='Harvest' component={FarmOverviewScreen} />
                <Tab.Screen name='Profile' component={ProfileScreen} />
            </Tab.Navigator>
        </DrawerProvider>
    )
}
