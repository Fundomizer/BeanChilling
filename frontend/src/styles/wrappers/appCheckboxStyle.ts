import { StyleSheet } from "react-native";
import { COLORS, TYPOGRAPHY } from "../theme";

// Create more styles here then reference it in the export
const BASE_STYLE = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    box: {
        backgroundColor: 'white',
        color: COLORS.accentColor
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
    },
},)

export const CHECKBOX_STYLES = {
    base: BASE_STYLE,
}