import { StyleSheet } from "react-native";
import { COLORS, SPACING, TYPOGRAPHY } from "../theme";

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