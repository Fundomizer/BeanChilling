import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, SPACING, TYPOGRAPHY } from '../theme';

/**
 * A full-bleed map with two things floating over it: the style switcher pinned
 * under the header, and the geotag prompt that rises from the footer.
 */
export const mapScreenStyles = StyleSheet.create({
    parentView: {
        flex: 1,
        // The map tiles arrive a beat after the screen mounts; without a ground
        // colour that gap shows the platform default, which is white on iOS and
        // flashes against the app's cream.
        backgroundColor: COLORS.background,
    },
    // Hand-tuned to sit clear of the header and of the Cancel action, so these
    // two offsets are a design decision rather than steps on the spacing scale.
    menu: {
        flexDirection: "row",
        gap: SPACING.container.elementSpacing,
        position: "absolute",
        top: 80,
        right: 60,
    },
    styleButton: {
        backgroundColor: COLORS.mapControlSurface,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        paddingVertical: 8,
        paddingHorizontal: 14,
    },
    styleButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        color: COLORS.onTabBar,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        fontWeight: TYPOGRAPHY.weights.large,
    },
    /**
     * The geotag prompt is a banner, not a toast.
     *
     * A toast dismisses itself, and dismissing it cancelled geotag mode - so
     * the mode expired while the user was still deciding where the tree goes.
     * This stays up until they place a pin or cancel.
     */
    geotagBanner: {
        position: 'absolute',
        top: 24,
        left: 0,
        right: 0,
        alignItems: 'center',
        gap: 10,
    },
    geotagPrompt: {
        backgroundColor: COLORS.amber,
        paddingVertical: 12,
        paddingHorizontal: 28,
        borderRadius: 26,
    },
    geotagPromptLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.medium,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.onTabBar,
    },
    geotagCancel: {
        backgroundColor: COLORS.inkText,
        paddingVertical: 10,
        paddingHorizontal: 26,
        borderRadius: 22,
    },
    geotagCancelLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.onTabBar,
    },
    // Stands in for the map until the farm's real coordinates are known --
    // see the note by FARM_MIN_ZOOM in MapScreen.tsx for why this matters
    // beyond just looking nicer than a map that opens somewhere wrong.
    mapLoading: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
})
