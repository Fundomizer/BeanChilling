import { StyleSheet } from "react-native";
import { COLORS, READABLE_COLUMN, SPACING, TEXT_STYLES, TYPOGRAPHY } from "../theme";

export const authSharedStyles = StyleSheet.create({
    rootView: {
        flex: 1,
    },
    background: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    mainView: {
        justifyContent: 'center',
        alignItems: 'center',
        gap: 20,
        marginBottom: '40%', // Push the form up a bit
    },
    formView: {
        gap: SPACING.container.elementSpacing,
        maxWidth: '80%',
        minWidth: '75%',
        width: '80%',
        alignItems: 'center',
    },
    nonFormText: {
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    footer: {
        textAlign: 'center'
    },
    goToOtherText: {
        textDecorationLine: 'underline',
        fontWeight: TYPOGRAPHY.weights.bold,
    },
    errorText: {
        color: COLORS.negative,
        fontSize: TYPOGRAPHY.sizes.normal,
        textAlign: 'center',
    },
})
/** Sign in and Create an account (Figma "Login", "Signup"). */
export const authStyles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: COLORS.rdSurface,
    },
    content: {
        ...READABLE_COLUMN,
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 24,
        paddingVertical: 32,
        gap: 16,
    },
    title: {
        ...TEXT_STYLES.headline,
        color: COLORS.rdText,
        textAlign: 'center',
        marginBottom: 12,
    },
    // A rule under a field ("At least 8 characters.")
    fieldHint: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.rdTextSecondary,
        marginTop: -4,
    },
    fields: {
        gap: 16,
    },
    // Sign in: fields, Remember me, the button and the Sign up link, held
    // closer together than anything else on the screen
    signInGroup: {
        gap: 16,
    },
    // Version and Server connection: unrelated to signing in, so set well apart
    footerGroup: {
        gap: 8,
        marginTop: 24,
    },
    inputInvalid: {
        borderColor: COLORS.dangerInk,
        borderWidth: 2,
    },
    errorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: -8,
    },
    errorText: {
        ...TEXT_STYLES.body,
        flex: 1,
        color: COLORS.dangerInk,
    },
    rememberRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    switchRow: {
        minHeight: 48,
        justifyContent: 'center',
    },
    switchLine: {
        ...TEXT_STYLES.body,
        color: COLORS.rdText,
        textAlign: 'center',
        marginTop: 8,
    },
    switchLink: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
        textDecorationLine: 'underline',
    },
    orRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    orRule: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
        backgroundColor: COLORS.rdBorder,
    },
    orLabel: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    version: {
        ...TEXT_STYLES.body,
        color: COLORS.rdText,
        textAlign: 'center',
    },
    serverLink: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
        textAlign: 'center',
        textDecorationLine: 'underline',
    },
    agreeRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    // Held to the row's width so the sentence wraps under a large system font
    // instead of running off the right edge
    agreeCheckbox: {
        flex: 1,
    },
    agreeLabel: {
        textAlign: 'left',
    },
    // The fixed Sign in / Sign up bar: on the auth background, no rule above it
    actionBar: {
        backgroundColor: 'transparent',
        borderTopWidth: 0,
    },
})
