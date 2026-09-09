import { StyleSheet } from 'react-native';
import { BUTTON_STYLES, COLORS } from '../theme';

/** Figma 507:549 insets the fields 31dp and makes the save button 369x46. */
export const editInformationStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        paddingHorizontal: 31,
        paddingTop: 16,
        paddingBottom: 32,
    },
    saveButton: {
        ...BUTTON_STYLES.base.button,
        marginTop: 14,
        height: 46,
        justifyContent: 'center',
    },
    saveLabel: {
        ...BUTTON_STYLES.base.label,
    },
});
