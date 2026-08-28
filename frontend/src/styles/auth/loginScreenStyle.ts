import { StyleSheet } from "react-native";
import { BUTTON_STYLES, COLORS, TYPOGRAPHY } from "../theme";

export const loginscrnStyle = StyleSheet.create({
    header: {
        fontSize: TYPOGRAPHY.sizes.h1,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.accentColor,
    },
    loginButton: {
        ...BUTTON_STYLES.base.button,
        width: 300,
    },
    loginButtonLabel: {
        ...BUTTON_STYLES.base.label,
    },
    formsFooter: {
        minWidth: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    forgotPassword: {
        textDecorationColor: 'underline',
    }

})