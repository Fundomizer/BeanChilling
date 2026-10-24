import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

// The pin is a circle, so its radius is derived from its size rather than a
// pill token - the way common/Avatar.tsx derives an avatar's radius.
const PIN_SIZE = COMPONENT_STYLES.mapPinSize;

export const treeMarkerStyles = StyleSheet.create({
    pin: {
        width: PIN_SIZE,
        height: PIN_SIZE,
        borderRadius: PIN_SIZE / 2,
        backgroundColor: COLORS.menuCard,
        borderWidth: 2,
        borderColor: COLORS.arabicaGreen,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pinRobusta: {
        borderColor: COLORS.robustaBrown,
    },
    pinPending: {
        borderColor: COLORS.amber,
        borderStyle: 'dashed',
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.arabicaGreen,
    },
    labelRobusta: {
        color: COLORS.robustaBrown,
    },
});
