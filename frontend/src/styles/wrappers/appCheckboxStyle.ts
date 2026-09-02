import { COLORS, TYPOGRAPHY } from "../theme";

export const CHECKBOX_STYLES = {
    base: {
        container: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        box: {
            background: 'white',
            rippleColor: 'transparent',
            color: COLORS.accentColor
        },
        label: {
            fontFamily: TYPOGRAPHY.fontFamily,
            fontSize: TYPOGRAPHY.sizes.normal,
        },
    },
} as const;