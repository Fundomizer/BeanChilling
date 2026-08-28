import { StyleSheet } from "react-native";
import { BUTTON_STYLES, COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from "../theme";

export const signupscrnStyle = StyleSheet.create({
    header: {
        fontSize: TYPOGRAPHY.sizes.h1,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.accentColor,
    },
    signupButton: {
        ...BUTTON_STYLES.base.button,
        width: 300,
    },
    signupButtonLabel: {
        ...BUTTON_STYLES.base.label,
    },
})

