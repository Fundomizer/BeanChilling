import { StyleSheet } from "react-native";
import { BUTTON_STYLES, COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from "../theme";

export const landingscrnStyles = StyleSheet.create({
    messageWrapper: {
        minWidth: '70%',
        maxWidth: '95%',
        display: 'flex',
        padding: 10,
    },
    welcomeMsg: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.xLarge,
        color: 'white'
    },
    beanchilling: {
        color: COLORS.headerTextColor,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.xLarge,
    },
    description: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.medium,
        fontWeight: TYPOGRAPHY.weights.thin,
        color: 'white'
    },
    loginButton: {
        ...BUTTON_STYLES.base.button,
        width: 300,
    },
    loginButtonLabel: {
        ...BUTTON_STYLES.base.label
    },
    signupButton: {
        ...BUTTON_STYLES.outlinedOnly.button,
        width: 300,
    },
    signupButtonLabel: {
        ...BUTTON_STYLES.outlinedOnly.label
    },
    guestLink: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: 'white',
        textAlign: 'center',
        textDecorationLine: 'underline',
    },
    butWrapper: {
        gap: SPACING.container.elementSpacing + 10,
        padding: 10,
    },
    coffeeWrapper: {
        resizeMode: 'contain',
        height: 300,
    },
})
