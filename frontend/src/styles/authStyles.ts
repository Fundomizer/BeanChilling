import { StyleSheet, TextStyle } from "react-native";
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
        borderRadius: COMPONENT_STYLES.buttonRadius,
    },
    loginButLbl: {
        color: 'white',
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    signupBut: {
        outlineColor: COLORS.accentColor,
        outlineWidth: 3,
        width: 300,
        borderRadius: COMPONENT_STYLES.buttonRadius,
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
