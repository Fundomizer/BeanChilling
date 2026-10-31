import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TYPOGRAPHY, READABLE_COLUMN } from '../theme';

/** Forms on the redesign's page ground, inside the 16dp gutter. */
export const formScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.rdSurface,
    },
    content: {
        ...READABLE_COLUMN,
        flexGrow: 1,
        paddingHorizontal: RD_SHAPE.gutter,
        paddingTop: 8,
        paddingBottom: 32,
    },
    saveError: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.dangerInk,
    },
    // The main action, fixed under the scrolling fields
    footer: {
        paddingTop: 12,
        paddingHorizontal: RD_SHAPE.gutter,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.rdBorderSubtle,
        backgroundColor: COLORS.rdSurface,
    },
    footerInner: {
        ...READABLE_COLUMN,
        gap: 8,
    },
})
