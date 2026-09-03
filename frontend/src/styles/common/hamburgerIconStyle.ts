import { StyleSheet } from 'react-native';
import { COLORS } from '../theme';

export const hamburgerIconStyles = StyleSheet.create({
    container: {
        width: 26,
        justifyContent: 'center',
        gap: 4,
    },
    bar: {
        height: 3,
        borderRadius: 6,
        backgroundColor: COLORS.tabBarBackground,
        opacity: 0.85,
    },
})
