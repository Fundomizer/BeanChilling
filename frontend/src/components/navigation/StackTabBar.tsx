import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS } from '../../styles/theme';
import { appTabBarStyles } from '../../styles/navigation/appTabBarStyle';
import { HomeTabParams, RootStackParams } from '../../types/navigationTypes';

export type TabName = keyof HomeTabParams

const TABS: { name: TabName; label: string; icon: string }[] = [
    { name: 'Home', label: 'Home', icon: 'home-outline' },
    { name: 'Farms', label: 'Farms', icon: 'tractor-variant' },
    { name: 'Scanner', label: 'Scan', icon: 'image-filter-center-focus-weak' },
    { name: 'Harvest', label: 'Harvest', icon: 'basket-outline' },
    { name: 'Profile', label: 'Profile', icon: 'account-outline' },
]

/** Goes to a tab of the signed-in app from a screen stacked above it. */
export function useGoToTab() {
    const navigation = useNavigation<StackNavigationProp<RootStackParams>>()
    return (tab: TabName) => navigation.popTo('Home', { screen: tab } as never)
}

/**
 * The bottom navigation on screens stacked over the tabs (Figma redesign:
 * "always have the bottom nav bar"). It looks like the tab bar and marks
 * the tab the screen belongs to. A screen holding unsaved entry passes
 * `onTabPress` and asks first (continue, keep as draft, or discard);
 * without it, a tap just goes there.
 */
export default function StackTabBar({ active, onTabPress }: { active: TabName; onTabPress?: (tab: TabName) => void }) {
    const insets = useSafeAreaInsets()
    const short = useWindowDimensions().height < 500
    const goToTab = useGoToTab()

    return (
        <View style={[appTabBarStyles.bar, short && appTabBarStyles.barShort, { paddingBottom: insets.bottom }]}>
            {TABS.map((tab) => {
                const focused = tab.name === active
                const isScan = tab.name === 'Scanner'
                return (
                    <Pressable
                        key={tab.name}
                        onPress={() => (onTabPress ? onTabPress(tab.name) : goToTab(tab.name))}
                        style={appTabBarStyles.tab}
                        accessibilityRole="button"
                        accessibilityState={focused ? { selected: true } : {}}
                        accessibilityLabel={tab.label}
                    >
                        <View style={[appTabBarStyles.item, short && appTabBarStyles.itemShort]}>
                            {isScan ? (
                                <View style={appTabBarStyles.scanButton}>
                                    <MaterialDesignIcons name={tab.icon as never} size={30} color={COLORS.rdOnInverseBar} />
                                </View>
                            ) : (
                                <View style={[appTabBarStyles.indicator, focused && appTabBarStyles.indicatorActive]}>
                                    <MaterialDesignIcons name={tab.icon as never} size={24} color={focused ? COLORS.rdOnPrimaryContainer : COLORS.rdTextSecondary} />
                                </View>
                            )}
                            {!short && (
                                <Text style={[appTabBarStyles.label, focused && appTabBarStyles.labelActive]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                                    {tab.label}
                                </Text>
                            )}
                        </View>
                    </Pressable>
                )
            })}
        </View>
    )
}
