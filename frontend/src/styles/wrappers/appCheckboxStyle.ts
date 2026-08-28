import { COLORS, COMPONENT_STYLES } from "../theme";

export const DROPDOWN_STYLES = {
    leftIcon: {
        width: 16,
        height: 16,
        marginRight: 20,
        marginLeft: 5,
    },
    base: {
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
} as const