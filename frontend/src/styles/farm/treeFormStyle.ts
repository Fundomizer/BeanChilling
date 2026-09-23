import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** The one control the shared form pieces do not already cover: the date row. */
export const treeFormStyles = StyleSheet.create({
    dateField: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        backgroundColor: COLORS.inputSurface,
        borderWidth: 1,
        borderColor: COLORS.inputBorder,
    },
    dateText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.inkText,
    },
});
