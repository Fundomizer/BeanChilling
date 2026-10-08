import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

/**
 * The FAB's own fill and its action rows. The FAB's fill colour and backdrop
 * are scalars FAB.Group reads back out as props rather than applying as a
 * style, so those live as direct COLORS references in MapFabMenu.tsx instead
 * of fake keys here.
 */
// The map style button sits in the right gutter just above the footer
// (mapScreenStyles.styleButtonSlot); the FAB stacks above it, one button's
// height plus a gap higher.
export const STYLE_BUTTON_LIFT = 100;
export const STYLE_BUTTON_SIZE = 44;
const FAB_SIZE = 56;
const FAB_LIFT = STYLE_BUTTON_LIFT + STYLE_BUTTON_SIZE + 12;
// Right offset that centres the style button under the FAB (16dp gutter)
export const STYLE_BUTTON_RIGHT = 16 + (FAB_SIZE - STYLE_BUTTON_SIZE) / 2;

export const mapFabMenuStyles = StyleSheet.create({
    fab: {
        backgroundColor: COLORS.arabicaGreenDeep,
        marginBottom: FAB_LIFT,
    },
    // The lone button a roaster gets: sits where the menu's FAB would (right
    // gutter, same lift above the footer) but outside FAB.Group's own layout.
    singleFab: {
        position: 'absolute',
        right: 16,
        bottom: FAB_LIFT,
        backgroundColor: COLORS.arabicaGreenDeep,
    },
    actionButton: {
        backgroundColor: COLORS.mapCanvas,
    },
    // Paper's label card is transparent in this theme, so without a fill the
    // words sit straight on the map and get lost among its road names and
    // buildings. Same cream as the round button beside it.
    actionLabelContainer: {
        backgroundColor: COLORS.mapCanvas,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        borderRadius: 12,
        elevation: 3,
    },
    actionLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        color: COLORS.inkText,
        fontWeight: TYPOGRAPHY.weights.large,
    },
})
