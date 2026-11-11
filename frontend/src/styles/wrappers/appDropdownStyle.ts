import { StyleSheet } from "react-native";
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from "../theme";

// Create more styles here then reference it in the export
const BASE_STYLE = StyleSheet.create({
    dropdownContainer: {
        minWidth: '100%',
        minHeight: 56,
        paddingHorizontal: 16,
        // The tappable row inside fills the height (AppDropdown's touchHeight);
        // a choice that wraps to two lines grows the row
        paddingVertical: 0,
        backgroundColor: COLORS.rdCard,
        borderColor: COLORS.rdBorder,
        borderWidth: 1,
        borderRadius: 12,
        justifyContent: 'center',
    },
    optionsContainer: {
        borderColor: COLORS.textInputBorderColor,
        borderWidth: 1,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        backgroundColor: 'white',
        marginTop: -25,
    },
    itemContainer: {
        marginHorizontal: 10,
        borderBottomColor: '#cdcccce7',
        borderBottomWidth: 1,
    },
    itemText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    selectedText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    placeholder: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
    },
    touchSpacer: {
        justifyContent: 'center',
    },
    leftIcon: {
        width: 16,
        height: 16,
        marginRight: 20,
        marginLeft: 5,
    },
})

export const DROPDOWN_STYLES = {
    base: BASE_STYLE,
}
