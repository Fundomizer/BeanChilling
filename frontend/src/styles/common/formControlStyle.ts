import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** Shapes shared by the controls the form screens drop into FormField. */
export const formControlStyles = StyleSheet.create({
    // A control with a button beside it, e.g. Location and its map pin
    withTrailing: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingRight: 12,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        backgroundColor: COLORS.inputSurface,
    },
    grow: {
        flex: 1,
    },
    textArea: {
        minHeight: 110,
        textAlignVertical: 'top',
    },
    // Quantity and its unit dropdown sit on one line
    split: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    splitMain: {
        flex: 2,
    },
    splitUnit: {
        flex: 1,
    },
    locationButtonWrapper: {
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'space-evenly',
        gap: 20,
    },
    locationButtons: {
        flex: 1,
        backgroundColor: COLORS.accentGreen,
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        alignItems: 'center'
    },
    locationButtonLabels: {
        color: COLORS.white,
        fontSize: TYPOGRAPHY.sizes.normal,
    }


})
