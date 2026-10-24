import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';
import { STYLE_BUTTON_LIFT, STYLE_BUTTON_RIGHT, STYLE_BUTTON_SIZE } from './mapFabMenuStyle';

/**
 * A full-bleed map with two things floating over it: the style switcher in the
 * right gutter under the + button, and the geotag prompt that rises from the
 * footer.
 */
export const mapScreenStyles = StyleSheet.create({
    parentView: {
        flex: 1,
        // The map tiles arrive a beat after the screen mounts; without a ground
        // colour that gap shows the platform default, which is white on iOS and
        // flashes against the app's cream.
        backgroundColor: COLORS.background,
    },
    // Its own box so overlays like the legend sit on the map, below the header
    mapArea: {
        flex: 1,
    },
    // Centred under the + button (mapFabMenuStyle.ts lifts the + to make
    // room); the name chip, when shown, grows out to its left
    styleButtonSlot: {
        position: "absolute",
        right: STYLE_BUTTON_RIGHT,
        bottom: STYLE_BUTTON_LIFT,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    // Same cream round button and outline as the + menu's action buttons
    styleButton: {
        width: STYLE_BUTTON_SIZE,
        height: STYLE_BUTTON_SIZE,
        borderRadius: STYLE_BUTTON_SIZE / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: COLORS.mapCanvas,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        elevation: 3,
    },
    // Names the style for a moment after a tap, since an icon alone can be ambiguous
    styleNameChip: {
        backgroundColor: COLORS.mapControlSurface,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        paddingVertical: 6,
        paddingHorizontal: 12,
    },
    styleNameLabel: {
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
