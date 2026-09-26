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
    // The base input and dropdown styles claim minWidth 100% so they fill a
    // column; inside a row that pushes the neighbour off the screen, so the
    // members of a row drop it
    grow: {
        flex: 1,
        minWidth: 0,
    },
    // Small explanatory line under a control
    hint: {
        marginTop: 6,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.cardMeta,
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
        minWidth: 0,
    },
    splitUnit: {
        flex: 1,
        minWidth: 0,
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
    },
    // A form's positive counterpart to formScreenStyles.saveError -- e.g.
    // Help & Support confirming a submit went through, in place rather than
    // navigating away (there's no record to return to).
    confirmation: {
        marginBottom: 12,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.positive,
    },
})
