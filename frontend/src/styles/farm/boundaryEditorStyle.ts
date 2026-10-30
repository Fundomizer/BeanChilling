import { StyleSheet } from 'react-native';
import { COLORS } from '../theme';

/** Corner, "+" and "−" handles of Edit farm boundary. */
export const boundaryEditorStyles = StyleSheet.create({
    corner: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 3,
        borderColor: COLORS.rdOnPrimaryContainer,
        backgroundColor: COLORS.rdCard,
    },
    cornerSelected: {
        borderColor: COLORS.rdPrimary,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    add: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: COLORS.rdOnPrimaryContainer,
        backgroundColor: COLORS.rdCard,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addLabel: {
        fontSize: 15,
        lineHeight: 17,
        fontWeight: '700',
        color: COLORS.rdOnPrimaryContainer,
    },
    // Big enough that the "−" in its top-right sits clear of the corner's handle
    removeWrap: {
        width: 40,
        height: 40,
    },
    remove: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: COLORS.dangerInk,
        alignItems: 'center',
        justifyContent: 'center',
    },
    removeLabel: {
        fontSize: 17,
        lineHeight: 19,
        fontWeight: '700',
        color: COLORS.rdOnPrimary,
    },
})
