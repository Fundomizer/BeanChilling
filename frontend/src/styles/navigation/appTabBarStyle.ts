import { StyleSheet } from 'react-native'
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme'

export const appTabBarStyles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        backgroundColor: COLORS.tabBarBackground,
        paddingTop: 10,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        gap: 3,
        paddingBottom: 10,
    },
    // The active tab sits in a rounded pill, per the designs
    pill: {
        width: 60,
        height: 45,
        borderRadius: COMPONENT_STYLES.pillBorderRadius,
        alignItems: 'center',
        justifyContent: 'center',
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
