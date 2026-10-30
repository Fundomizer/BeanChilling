import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** Same footprint as the sheet's old photo box, so the sheet keeps its height. */
export const photoSlotStyles = StyleSheet.create({
    box: {
        height: 96,
        borderRadius: 12,
        backgroundColor: COLORS.rdContainerHigh,
        marginBottom: 12,
        overflow: 'hidden',
        justifyContent: 'center',
    },
    invalid: {
        borderWidth: 2,
        borderColor: COLORS.dangerInk,
    },
    emptyActions: {
        flexDirection: 'row',
        gap: 10,
        paddingHorizontal: 12,
    },
    // 48dp tall: Android's minimum touch target
    button: {
        flex: 1,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdCard,
    },
    buttonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.h5,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.rdPrimary,
    },
    preview: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        resizeMode: 'cover',
    },
    chips: {
        position: 'absolute',
        right: 8,
        bottom: 8,
        flexDirection: 'row',
        gap: 8,
    },
    chip: {
        minHeight: 36,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 12,
        borderRadius: COMPONENT_STYLES.pillBorderRadius,
        backgroundColor: COLORS.rdSurfaceInverse,
    },
    chipLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.onTabBar,
    },
    disabled: {
        opacity: COMPONENT_STYLES.disabledOpacity,
    },
});
