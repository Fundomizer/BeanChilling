import { StyleSheet } from "react-native";
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from "../theme";

// Create more styles here then reference it in the export
const BASE_STYLE = StyleSheet.create({
    leftIcon: {
        width: 20,
        height: 20,
    },
    input: {
        fontSize: TYPOGRAPHY.sizes.normal,
        flex: 1,
        minWidth: '100%',
        height: 50,
        minHeight: 40,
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
    // A multiline box grows with what's typed instead of keeping the
    // single-line 50px height: held at that height, the text scrolled up
    // past the top border. Paper only reads a numeric height, so it is
    // cleared rather than set to 'auto', and flex is dropped because flex: 1
    // inside a scrolling form pins the box to its minHeight.
    multilineInput: {
        height: undefined,
        flex: 0,
    },
    // Applied to the native input (Paper's contentStyle). The vertical
    // padding is where Android clips scrolled text, so lines disappear
    // inside the box instead of across its border; past maxHeight the
    // text scrolls instead of the box growing down the screen.
    multilineContent: {
        maxHeight: 240,
        paddingTop: 14,
        paddingBottom: 14,
    },
    leftIconWrapper: {
        width: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
        // Adjust these if icon is not aligned
        marginTop: 0,
        marginBottom: 12,
    },
    rightIconWrapper: {
        width: 24,
        height: 24,
        justifyContent: 'center',
        alignItems: 'center',
        // Adjust these if icon is not aligned
        marginTop: 0,
        marginBottom: 12,
    }
})

export const TEXT_INPUT_STYLE = {
    base: BASE_STYLE,
};
