import { StyleSheet } from "react-native";
import { BUTTON_STYLES, COLORS, COMPONENT_STYLES, TYPOGRAPHY } from "../theme";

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
    // BUTTON_STYLES sets a backgroundColor, which overrides Paper's own
    // disabled tint -- so dim it the way ActionButton does instead
    loginButtonDisabled: {
        opacity: COMPONENT_STYLES.disabledOpacity,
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
        // textDecorationColor takes a colour, so the underline never drew
        textDecorationLine: 'underline',
    },
    // Quiet on purpose: a way out when the server can't be reached, not part of the sign-in
    serverLink: {
        color: COLORS.neutral,
        fontSize: TYPOGRAPHY.sizes.body,
        textDecorationLine: 'underline',
    },
    // For bug reports: which build is this
    versionText: {
        color: COLORS.neutral,
        fontSize: TYPOGRAPHY.sizes.xSmall,
    },
    notice: {
        color: COLORS.neutral,
        fontSize: TYPOGRAPHY.sizes.normal,
        textAlign: 'center',
    },
    guestLink: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: 'black',
        textAlign: 'center',
        textDecorationLine: 'underline',
    },

})