import { StyleSheet } from "react-native";
import { COLORS, COMPONENT_STYLES } from "../theme";

export const AppTextInputStyle = StyleSheet.create({ // TODO put this into an external style sheet
    leftIcon: {
        width: 20,
        height: 20,
    },
    input: {
        flex: 1,
        minWidth: '100%',
        minHeight: 50,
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
    
});