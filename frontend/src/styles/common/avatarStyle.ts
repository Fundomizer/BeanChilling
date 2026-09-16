import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const avatarStyles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Sized by the component so it scales with the avatar
    initials: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.onTabBar,
    },
    image: {
        resizeMode: 'cover',
    },
    // Figma 504:381 puts a 20dp pencil badge on the avatar's upper right
    editBadge: {
        position: 'absolute',
        right: 0,
        top: 6,
        width: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.menuCard,
    },
});
