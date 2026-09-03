import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

/**
 * Figma frame 512:179 draws the panel 257dp wide in a 428dp frame, so the panel
 * takes 60% of the screen. Kept as a ratio rather than a fixed 257dp so it holds
 * the same proportion on narrower and wider devices.
 */
export const DRAWER_WIDTH_RATIO = 257 / 428

export const appDrawerStyles = StyleSheet.create({
    root: {
        flex: 1,
        flexDirection: 'row',
    },
    // Width is applied at render time from DRAWER_WIDTH_RATIO
    panel: {
        backgroundColor: COLORS.drawerBackground,
    },
    // The area beside the panel: transparent, but closes the drawer when tapped
    rest: {
        flex: 1,
    },
    close: {
        alignSelf: 'flex-end',
        paddingHorizontal: 18,
        paddingVertical: 14,
    },
    identity: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 22,
        paddingBottom: 20,
    },
    avatar: {
        width: 58,
        height: 58,
        borderRadius: 29,
    },
    identityText: {
        flex: 1,
    },
    name: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: 23,
        color: COLORS.brandText,
    },
    role: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.light,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.brandText,
    },
    items: {
        flex: 1,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.drawerDivider,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 26,
        height: 57,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.drawerDivider,
    },
    rowLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.regular,
        fontSize: TYPOGRAPHY.sizes.h3,
        color: COLORS.drawerItem,
    },
    logout: {
        borderBottomWidth: 0,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.drawerDivider,
        height: undefined,
        paddingTop: 16,
    },
    logoutLabel: {
        color: COLORS.drawerLogout,
    },
})
