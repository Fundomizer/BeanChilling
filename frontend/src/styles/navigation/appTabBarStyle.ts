import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

/**
 * The redesigned bar sits on the page cream rather than on a dark band, and
 * marks the active tab by colour alone - there is no filled pill behind it.
 *
 * The bottom band includes the space where the device's home indicator sits, so
 * the bar pads itself by the bottom safe-area inset rather than stacking on it.
 */
export const appTabBarStyles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        backgroundColor: COLORS.tabBarBackground,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.tabBarBorder,
        paddingTop: 8,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
    },
    // Groups the icon with its label; carries no background of its own
    item: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingBottom: 6,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xxSmall,
        color: COLORS.tabBarInactive,
    },
    labelActive: {
        fontWeight: TYPOGRAPHY.weights.medium,
        color: COLORS.tabBarActive,
    },
})
