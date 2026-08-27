import { Dimensions, StyleSheet, TextStyle } from "react-native";
import { COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from "./theme";

export const landingscrnStyles = StyleSheet.create({
    msgWrapper: {
        minWidth: '70%',
        maxWidth: '95%',
        display: 'flex',
        padding: 10,
    },
    wlcmMsg: {
        fontFamily: TYPOGRAPHY.fontStyle,
        // TODO find a way to cascade this to other <Text> objects.
        // You'll be spamming 'fontFamily' and other properties in the future just for that <Text> object to have the default font styling
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.xLarge,
        color: 'white'
    },
    beanchilling: {
        color: COLORS.mainTextColor,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.xLarge,
    },
    description: {
        fontFamily: TYPOGRAPHY.fontStyle,
        fontSize: TYPOGRAPHY.sizes.medium,
        fontWeight: TYPOGRAPHY.weights.thin,
        color: 'white'
    },
    loginBut: {
        outlineColor: COLORS.accentColor,
        backgroundColor: COLORS.accentColor,
        outlineWidth: 3,
        width: 300,
        borderRadius: COMPONENT_STYLES.buttonBorderRadius,
    },
    loginButLbl: {
        color: 'white',
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    signupBut: {
        outlineColor: COLORS.accentColor,
        outlineWidth: 3,
        width: 300,
        borderRadius: COMPONENT_STYLES.buttonBorderRadius,
    },
    signupButLbl: {
        color: COLORS.accentColor,
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    butWrapper: {
        gap: SPACING.container.elementSpacing + 10,
        padding: 10,
    },
    cffStyle: {
        resizeMode: 'contain',
        height: 300,
    },
    background: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    mainView: {
        flex: 1,
    },
})

export const signupscrnStyle = StyleSheet.create({
    background: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    mainView: {
        flex: 1,
    },
    header: {
        fontSize: TYPOGRAPHY.sizes.h1,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.accentColor,
    },
    formView: {
        gap: SPACING.container.elementSpacing,
        maxWidth: '80%',
        minWidth: '75%',
        width: '80%',
        alignItems: 'center',
    },
    roleDropDownStyle: {
        minWidth: '100%',
        paddingLeft: 16,
        paddingRight: 16,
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
    nonFormText: {
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    loginText: {
        textDecorationLine: 'underline',
        fontWeight: TYPOGRAPHY.weights.bold,
    },
    signupBut: {
        outlineColor: COLORS.accentColor,
        backgroundColor: COLORS.accentColor,
        outlineWidth: 3,
        width: 300,
        borderRadius: COMPONENT_STYLES.buttonBorderRadius,
    },
    signupButLbl: {
        color: 'white',
        fontSize: TYPOGRAPHY.sizes.normal,
    },
})

export const loginscrnStyle = StyleSheet.create({
    mainView: {
        flex: 1,
    },
    background: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    header: {
        fontSize: TYPOGRAPHY.sizes.h1,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.accentColor,
    },
    formView: {
        gap: SPACING.container.elementSpacing,
        maxWidth: '80%',
        minWidth: '75%',
        width: '80%',
        alignItems: 'center',
    },
    loginBut: {
        outlineColor: COLORS.accentColor,
        backgroundColor: COLORS.accentColor,
        outlineWidth: 3,
        width: 300,
        borderRadius: COMPONENT_STYLES.buttonBorderRadius,
    },
    loginLbl: {
        color: 'white',
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    nonFormText: {
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    loginText: {
        textDecorationLine: 'underline',
        fontWeight: TYPOGRAPHY.weights.bold,
    },
    s: {
        display: 'flex'
    }
})