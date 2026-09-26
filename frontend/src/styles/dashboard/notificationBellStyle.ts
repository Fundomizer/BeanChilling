import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const notificationBellStyles = StyleSheet.create({
    button: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Sits on the bell's top right corner
    badge: {
        position: 'absolute',
        top: 0,
        right: -2,
        minWidth: 16,
        height: 16,
        paddingHorizontal: 3,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.negative,
    },
    badgeLabel: {
        color: COLORS.onTabBar,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: 10,
        fontWeight: TYPOGRAPHY.weights.bold,
    },
})
