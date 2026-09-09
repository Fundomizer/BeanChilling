import { StyleSheet } from 'react-native';
import { COLORS } from '../theme';

export const avatarStyles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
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
