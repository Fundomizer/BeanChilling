export const COLORS = {
    // TODO add color scheme here
    accentColor: '#553737',
    headerTextColor: '#49291C',
    textInputBorderColor: '#C5C1C1',
    placeholderText: '',
    mainTextColor: '#000',
} as const

export const TYPOGRAPHY = {
    fontFamily: 'Outfit',
    sizes: {
        xLarge: 32,
        large: 26,
        big: 22,
        medium: 18,
        normal: 14,
        small: 10,
        h1: 26,
        h2: 22,
        h3: 20,
        h4: 18,
        h5: 16,
    },
    weights: {
        thin: '100',
        light: '300',
        regular: '400',
        medium: '500',
        large: '600',
        bold: '700',
    }
} as const

export const SPACING = {
    // TODO Add spacing here
    container: {
        elementSpacing: 10
    }
} as const

export const COMPONENT_STYLES = {
    buttonBorderRadius: 5,
    textInputBorderRadius: 15,
} as const

export const BUTTON_STYLES = {
    base: {
        button: {
            outlineColor: COLORS.accentColor,
            backgroundColor: COLORS.accentColor,
            borderRadius: COMPONENT_STYLES.buttonBorderRadius,
        },
        label: {
            color: 'white',
            fontSize: TYPOGRAPHY.sizes.normal,
        }
    },
    outlinedOnly: {
        button: {
            outlineColor: COLORS.accentColor,
            outlineWidth: 3,
            borderRadius: COMPONENT_STYLES.buttonBorderRadius,
        },
        label: {
            color: COLORS.accentColor,
            fontSize: TYPOGRAPHY.sizes.normal,
        }
    }
} as const 