import { StyleSheet } from "react-native";
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from "../theme";

// Create more styles here then reference it in the export
const BASE_STYLE = StyleSheet.create({
    leftIcon: {
        width: 20,
        height: 20,
    },
    input: {
        fontSize: TYPOGRAPHY.sizes.normal,
        flex: 1,
        minWidth: '100%',
        height: 50,
        minHeight: 40,
        backgroundColor: 'white',
        textAlignVertical: 'center',
        alignContent: 'center',
        justifyContent: 'center',
        borderColor: COLORS.textInputBorderColor,
        borderWidth: 1,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        borderTopLeftRadius: COMPONENT_STYLES.textInputBorderRadius,
        borderTopRightRadius: COMPONENT_STYLES.textInputBorderRadius,
    },
    leftIconWrapper: {
        width: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
        // Adjust these if icon is not aligned
        marginTop: 0,
        marginBottom: 12,
    },
    rightIconWrapper: {
        width: 24,
        height: 24,
        justifyContent: 'center',
        alignItems: 'center',
        // Adjust these if icon is not aligned
        marginTop: 0,
        marginBottom: 12,
    }
})

export const TEXT_INPUT_STYLE = {
    base: BASE_STYLE,
};
