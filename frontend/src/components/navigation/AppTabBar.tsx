import { Pressable, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS } from '../../styles/theme';
import { appTabBarStyles } from '../../styles/navigation/appTabBarStyle';

/**
 * Glyph for each route, keyed by the name given to Tab.Screen.
 *
 * Keeping this as data means changing the tab set is a one-line edit here plus
 * one in the navigator, not a rewrite of this component. The designs define
 * three role-specific tab sets (farmer, roaster, system admin) that differ only
 * in their items, so this map is the seam where that variation will live.
 */
const ROUTE_ICONS: Record<string, string> = {
    Home: 'home-outline',
    Farms: 'tractor-variant',
    Scanner: 'image-filter-center-focus-weak',
    Harvest: 'basket-outline',
    Profile: 'account-outline',
}

/** The Scanner tab is drawn as the raised round Scan button, named "Scan". */
const SCAN_ROUTE = 'Scanner'

const FALLBACK_ICON = 'circle-outline'

/**
 * Bottom navigation styled to the redesign (Figma "Navigation bar"): the
 * active tab sits in a tinted pill, and the scanner is a raised round button
 * in the middle, as scanning apps put it.
 *
 * Supplied to Tab.Navigator through its `tabBar` prop rather than built as a
 * standalone navbar, so React Navigation stays the single source of truth for
 * which tab is active and for the transitions between them.
 */
export default function AppTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets()
    // A screen can hide the bar while it is full screen (the Scanner's camera)
    const focusedOptions = descriptors[state.routes[state.index].key].options
    if ((focusedOptions.tabBarStyle as { display?: string } | undefined)?.display === 'none') return null

    return (
        // App.tsx insets only the top, so the bar extends behind the gesture
        // area and pads itself - matching the design, where the bar runs to the
        // bottom edge of the screen.
        <View style={[appTabBarStyles.bar, { paddingBottom: insets.bottom }]}>
            {state.routes.map((route, index) => {
                const { options } = descriptors[route.key]
                const label =
                    typeof options.tabBarLabel === 'string' ? options.tabBarLabel : (options.title ?? route.name)
                const isFocused = state.index === index

                function handlePress() {
                    const event = navigation.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                    })

                    if (!isFocused && !event.defaultPrevented) {
                        navigation.navigate(route.name, route.params)
                    }
                }

                function handleLongPress() {
                    navigation.emit({ type: 'tabLongPress', target: route.key })
                }

                const isScan = route.name === SCAN_ROUTE

                return (
                    <Pressable
                        key={route.key}
                        onPress={handlePress}
                        onLongPress={handleLongPress}
                        style={appTabBarStyles.tab}
                        accessibilityRole="button"
                        accessibilityState={isFocused ? { selected: true } : {}}
                        accessibilityLabel={options.tabBarAccessibilityLabel ?? (isScan ? 'Scan' : String(label))}
                    >
                        {isScan ? (
                            <View style={appTabBarStyles.item}>
                                <View style={appTabBarStyles.scanButton}>
                                    <MaterialDesignIcons
                                        name={ROUTE_ICONS.Scanner as never}
                                        size={30}
                                        color={COLORS.rdOnInverseBar}
                                    />
                                </View>
                                <Text style={[appTabBarStyles.label, isFocused && appTabBarStyles.labelActive]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                                    Scan
                                </Text>
                            </View>
                        ) : (
                            <View style={appTabBarStyles.item}>
                                <View style={[appTabBarStyles.indicator, isFocused && appTabBarStyles.indicatorActive]}>
                                    <MaterialDesignIcons
                                        name={(ROUTE_ICONS[route.name] ?? FALLBACK_ICON) as never}
                                        size={24}
                                        color={isFocused ? COLORS.rdOnPrimaryContainer : COLORS.rdTextSecondary}
                                    />
                                </View>
                                <Text style={[appTabBarStyles.label, isFocused && appTabBarStyles.labelActive]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                                    {String(label)}
                                </Text>
                            </View>
                        )}
                    </Pressable>
                )
            })}
        </View>
    )
}
