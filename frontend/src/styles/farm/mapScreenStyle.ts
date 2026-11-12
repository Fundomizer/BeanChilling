import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY } from '../theme';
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
    // "Edit boundary", top-left across from the Satellite / Streets pill
    boundaryPill: {
        position: 'absolute',
        top: 16,
        left: 16,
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
    // "Tap map to place tree" and Cancel, over the top of the map (Figma "Map · Placing a tree")
    geotagBanner: {
        position: 'absolute',
        top: 80,
        left: 0,
        right: 0,
        alignItems: 'center',
        gap: 12,
    },
    geotagPrompt: {
        backgroundColor: COLORS.rdSurfaceInverse,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: RD_SHAPE.pill,
        elevation: 3,
    },
    geotagPromptLabel: {
        ...TEXT_STYLES.titleSmall,
        fontSize: 18,
        color: COLORS.rdTextInverse,
    },
    geotagCancel: {
        backgroundColor: COLORS.rdPrimaryContainer,
        paddingVertical: 10,
        paddingHorizontal: 24,
        borderRadius: RD_SHAPE.pill,
    },
    geotagCancelLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimaryContainer,
    },
    // Cancel and "Use this spot" side by side, wrapping on a narrow phone
    geotagActions: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 12,
        paddingHorizontal: RD_SHAPE.gutter,
    },
    geotagConfirm: {
        backgroundColor: COLORS.rdPrimary,
        paddingVertical: 10,
        paddingHorizontal: 24,
        borderRadius: RD_SHAPE.pill,
        elevation: 3,
    },
    geotagConfirmLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimary,
    },
    // Edit farm boundary (Figma "Map · Edit boundary"): a note card on the map,
    // and Reset / Undo / Save in place of the footer
    boundaryCard: {
        position: 'absolute',
        top: 64 + 12,
        left: RD_SHAPE.gutter,
        right: RD_SHAPE.gutter,
        padding: 16,
        gap: 2,
        borderRadius: 12,
        backgroundColor: COLORS.rdCard,
        elevation: 3,
    },
    boundaryCardTitle: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdText,
    },
    boundaryCardBody: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    boundaryBar: {
        gap: 8,
        paddingHorizontal: RD_SHAPE.gutter,
        paddingVertical: 16,
        backgroundColor: COLORS.rdSurface,
    },
    // 48dp tall touch area for a text button in the header's trailing slot
    boundaryResetButton: {
        minHeight: 48,
        paddingHorizontal: 12,
        justifyContent: 'center',
    },
    boundaryReset: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdText,
    },
    boundaryBarActions: {
        flexDirection: 'row',
        gap: 8,
    },
    boundarySave: {
        flex: 1,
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
