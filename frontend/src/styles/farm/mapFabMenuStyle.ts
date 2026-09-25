import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

/**
 * The FAB's own fill and its action rows. The FAB's fill colour and backdrop
 * are scalars FAB.Group reads back out as props rather than applying as a
 * style, so those live as direct COLORS references in MapFabMenu.tsx instead
 * of fake keys here.
 */
export const mapFabMenuStyles = StyleSheet.create({
    fab: {
        backgroundColor: COLORS.arabicaGreenDeep,
        marginBottom: 100, // Use this to control the position
    },
    // The lone button a roaster gets: sits where the menu's FAB would (right
    // gutter, same lift above the footer) but outside FAB.Group's own layout.
    singleFab: {
        position: 'absolute',
        right: 16,
        bottom: 100,
        backgroundColor: COLORS.arabicaGreenDeep,
    },
    actionButton: {
        backgroundColor: COLORS.mapCanvas,
    },
    actionLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        color: COLORS.inkText,
        fontWeight: TYPOGRAPHY.weights.large,
    },
})
