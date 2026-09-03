import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const profileScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        paddingBottom: 24,
    },
    // Figma 504:381: avatar, name and role centred above the white card
    identity: {
        alignItems: 'center',
        paddingTop: 22,
        paddingBottom: 26,
        gap: 2,
    },
    name: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.h2,
        color: COLORS.brandText,
    },
    role: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.roleText,
    },
    // Full-bleed white panel holding the menu
    card: {
        backgroundColor: COLORS.menuCard,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 8,
        overflow: 'hidden',
    },
    logout: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        height: 48,
        marginTop: 28,
        marginHorizontal: 31,
        borderRadius: 10,
        backgroundColor: COLORS.logoutSurface,
    },
    logoutLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.menuLabel,
    },
});
