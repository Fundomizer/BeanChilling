import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/**
 * Figma frame 501:37 puts the bar at y843 in a 926dp frame, so the whole
 * bottom band is 83dp - including the space where the device's home indicator
 * sits. The bar therefore pads itself by the bottom safe-area inset and keeps
 * its own content to the remainder, rather than stacking 83dp on top of it.
 */
export const appTabBarStyles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        backgroundColor: COLORS.tabBarBackground,
        paddingVertical: 3,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
    },
    // Wraps the icon and its label; tinted only for the active route
    pill: {
        width: 60,
        height: 53,
        borderRadius: COMPONENT_STYLES.pillBorderRadius,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
    },
    pillActive: {
        backgroundColor: COLORS.tabBarActivePill,
    },
    iconInactive: {
        opacity: 0.8,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xxSmall,
        color: COLORS.onTabBar,
    },
    labelInactive: {
        opacity: 0.8,
    },
})
