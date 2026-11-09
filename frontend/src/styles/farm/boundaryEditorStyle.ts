import { StyleSheet } from 'react-native';
import { COLORS } from '../theme';

/** Touch area of every boundary handle: 48dp, the Material minimum for a finger on a map. */
export const BOUNDARY_TARGET = 48

/** Corner and "+" handles of Edit farm boundary. */
export const boundaryEditorStyles = StyleSheet.create({
    cornerTarget: {
        width: BOUNDARY_TARGET,
        height: BOUNDARY_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
    },
    corner: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 3,
        borderColor: COLORS.rdOnPrimaryContainer,
        backgroundColor: COLORS.rdCard,
    },
    // Bigger as well as darker, so the chosen point reads without colour alone
    cornerSelected: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 4,
        borderColor: COLORS.rdPrimary,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    addTarget: {
        width: BOUNDARY_TARGET,
        height: BOUNDARY_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
    },
    add: {
        width: 26,
        height: 26,
        borderRadius: 13,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: COLORS.rdOnPrimaryContainer,
        backgroundColor: COLORS.rdCard,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addLabel: {
        fontSize: 16,
        lineHeight: 18,
        fontWeight: '700',
        color: COLORS.rdOnPrimaryContainer,
    },
})
