import { StyleSheet } from 'react-native';
import { CARD_SHADOW_SOFT, COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

const ZOOM_BUTTON_SIZE = 38;

/** How wide the scale bar is allowed to grow before it steps down a distance. */
export const SCALE_BAR_MAX_WIDTH = 90;

/**
 * A map with the pick controls floating over it: the live reading and the
 * style switcher across the top, zoom down the left, the scale bar in the
 * bottom corner, and the panel that accepts the pin underneath.
 */
export const chooseLocationStyles = StyleSheet.create({
    parentView: {
        flex: 1,
        backgroundColor: COLORS.rdSurface,
    },
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.container.elementSpacing,
        paddingHorizontal: SPACING.screen.horizontal,
        paddingVertical: 14,
        backgroundColor: COLORS.rdSurface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.divider,
    },
    bannerText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.lead,
        color: COLORS.rdTextSecondary,
    },
    searchRow: {
        paddingHorizontal: SPACING.screen.horizontal,
        paddingBottom: SPACING.container.elementSpacing,
        backgroundColor: COLORS.rdSurface,
    },
    // Results hang over the map rather than pushing it down, so the ground the
    // user is aiming at never moves while they read the list
    results: {
        position: 'absolute',
        top: 0,
        left: SPACING.screen.horizontal,
        right: SPACING.screen.horizontal,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.surface,
        overflow: 'hidden',
        ...CARD_SHADOW_SOFT,
        // Above the coordinate/style chips and zoom buttons (elevation 3),
        // which otherwise cover the first result
        elevation: 6,
        zIndex: 2,
    },
    resultRow: {
        paddingVertical: 14,
        paddingHorizontal: SPACING.card.padding,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.menuSeparator,
    },
    resultName: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.rdText,
    },
    resultEmpty: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.rdTextSecondary,
        padding: SPACING.card.padding,
    },
    // The map fills what is left between the banner and the panel, and every
    // control below is positioned against this box rather than the screen.
    mapArea: {
        flex: 1,
        overflow: 'hidden',
    },
    readingChip: {
        position: 'absolute',
        top: 16,
        left: 16,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.rdCard,
        // Android draws the native map's own labels above plain sibling
        // Views regardless of JSX order unless they're given a real
        // stacking layer -- same fix already used for the map FAB menu's
        // labels (mapFabMenuStyle.ts), needed here for the same reason.
        elevation: 3,
    },
    readingChipLabel: {
        fontFamily: TYPOGRAPHY.monoFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.rdText,
    },
    styleChip: {
        position: 'absolute',
        top: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.rdPrimaryContainer,
        elevation: 3,
    },
    styleChipLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.caption,
        fontWeight: TYPOGRAPHY.weights.large,
        letterSpacing: TYPOGRAPHY.tracking.wide,
        color: COLORS.rdOnPrimaryContainer,
    },
    zoomColumn: {
        position: 'absolute',
        top: 72,
        left: 16,
        gap: 8,
    },
    zoomButton: {
        width: ZOOM_BUTTON_SIZE,
        height: ZOOM_BUTTON_SIZE,
        borderRadius: COMPONENT_STYLES.buttonBorderRadius + 5,
        backgroundColor: COLORS.rdCard,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 3,
    },
    scaleBar: {
        position: 'absolute',
        left: 16,
        bottom: 16,
        gap: 4,
        elevation: 3,
    },
    scaleBarRule: {
        height: 2,
        borderRadius: 1,
        backgroundColor: COLORS.amber,
    },
    // Covers the map (old/fallback location) while a live GPS fix is in
    // flight on open -- same elevation reasoning as the other overlays.
    locatingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        backgroundColor: COLORS.rdSurface,
        elevation: 3,
    },
    locatingOverlayText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.rdTextSecondary,
    },
    scaleBarLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.caption,
        color: COLORS.amber,
    },
    panel: {
        paddingHorizontal: SPACING.screen.horizontal,
        paddingTop: SPACING.card.padding,
        paddingBottom: SPACING.screen.sectionGap,
        gap: SPACING.grid.gutter,
        backgroundColor: COLORS.rdSurface,
        ...CARD_SHADOW_SOFT,
    },
    panelReading: {
        fontFamily: TYPOGRAPHY.monoFamily,
        fontSize: TYPOGRAPHY.sizes.subhead,
        color: COLORS.rdText,
        textAlign: 'center',
    },
    panelActions: {
        flexDirection: 'row',
        gap: SPACING.container.elementSpacing,
    },
    // Confirm carries the weight, so it takes the larger share of the row
    cancelAction: {
        flex: 2,
    },
    confirmAction: {
        flex: 3,
    },
});
