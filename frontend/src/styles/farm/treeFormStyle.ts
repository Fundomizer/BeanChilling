import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TEXT_STYLES, TYPOGRAPHY } from '../theme';

/**
 * What the shared form pieces don't already cover: the date row, and the two
 * photo slots with their retake controls and variety suggestion.
 */
export const treeFormStyles = StyleSheet.create({
    dateField: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: COMPONENT_STYLES.textInputBorderRadius,
        backgroundColor: COLORS.rdCard,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
    },
    dateText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.rdText,
    },
    // Tall enough to tell one photo from another before replacing it
    photoBox: {
        height: 170,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.rdContainerHigh,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        overflow: 'hidden',
    },
    photo: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        resizeMode: 'cover',
    },
    photoEmptyLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.rdTextSecondary,
    },
    // Marks a photo that isn't saved yet, so it isn't mistaken for the saved one
    newBadge: {
        position: 'absolute',
        top: 10,
        left: 10,
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: COMPONENT_STYLES.pillBorderRadius,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    newBadgeLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.rdOnPrimaryContainer,
    },
    photoHint: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.rdTextSecondary,
        marginTop: 6,
    },
    photoActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 8,
    },
    // At least 48dp tall, the touch-target size Android recommends
    photoButton: {
        flex: 1,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: 24,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    photoButtonDisabled: {
        opacity: COMPONENT_STYLES.disabledOpacity,
    },
    photoButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.rdOnPrimaryContainer,
    },
    undoLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.rdText,
    },
    suggestionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 8,
    },
    suggestionText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.rdTextSecondary,
        marginTop: 8,
    },
    errorText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.dangerInk,
        marginTop: 8,
    },
    // Tree ID and Date documented: shown in the form, never edited
    readOnlyField: {
        minHeight: 56,
        justifyContent: 'center',
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdContainerHigh,
    },
    readOnlyId: {
        ...TEXT_STYLES.tag,
        color: COLORS.rdText,
    },
    locationRow: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdCard,
    },
    locationValue: {
        ...TEXT_STYLES.tag,
        color: COLORS.rdText,
    },
    moveLink: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
})
