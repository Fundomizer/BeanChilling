import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

const AVATAR_SIZE = 46;

/**
 * The farm's trees as a list, opened from the map footer.
 *
 * The map answers "where", this answers "which": a farmer looking for one
 * documented tree should not have to find its pin by eye.
 */
export const treeListSheetStyles = StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: COLORS.imageScrim,
    },
    backdropTouchable: {
        flex: 1,
    },
    sheet: {
        maxHeight: '75%',
        backgroundColor: COLORS.mapCanvas,
        borderTopLeftRadius: COMPONENT_STYLES.panelBorderRadius,
        borderTopRightRadius: COMPONENT_STYLES.panelBorderRadius,
        paddingTop: 10,
    },
    dragHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.imagePlaceholder,
        marginBottom: 14,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 20,
        paddingBottom: 14,
    },
    title: {
        flex: 1,
        fontFamily: TYPOGRAPHY.displayFamily,
        fontSize: TYPOGRAPHY.sizes.h3,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.inkText,
    },
    closeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: COMPONENT_STYLES.pillBorderRadius + 7,
        backgroundColor: COLORS.tintedFill,
    },
    closeLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.menuLabel,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderTopWidth: 1,
        borderTopColor: COLORS.cardBorder,
    },
    // The variety tint, so the list reads the same way the map markers do
    avatar: {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: AVATAR_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.medium,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.onTabBar,
    },
    details: {
        flex: 1,
        gap: 2,
    },
    pending: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.caption,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.amber,
    },
    name: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.lead,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.inkText,
    },
    coordinates: {
        fontFamily: TYPOGRAPHY.monoFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.mutedInk,
    },
    trailing: {
        alignItems: 'flex-end',
        gap: 4,
    },
    planted: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.menuLabel,
    },
    locate: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.arabicaGreen,
    },
    empty: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.lead,
        color: COLORS.mutedInk,
        textAlign: 'center',
        paddingHorizontal: 20,
        paddingVertical: 32,
    },
});
