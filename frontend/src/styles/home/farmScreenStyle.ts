import { StyleSheet } from 'react-native';
import { CARD_SHADOW, SPACING } from '../theme';

export const farmScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
    },
    // Sits above the list and clear of the tab bar
    floatingAction: {
        position: 'absolute',
        right: SPACING.screen.horizontal,
        bottom: 24,
        ...CARD_SHADOW,
    },
})
