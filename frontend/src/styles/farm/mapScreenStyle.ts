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
        // Darker than COLORS.imageScrim: this chip carries a label and has to
        // stay readable over satellite tiles, not just tint them.
        backgroundColor: "rgba(20, 24, 20, 0.75)",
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
    geotagToast: {
        // Near-opaque, so the instruction reads over any tile the user has
        // panned to; the scrim token is too sheer to carry body text.
        backgroundColor: 'rgba(20, 24, 20, 0.9)',
        borderRadius: COMPONENT_STYLES.cardBorderRadius,
        // Inset by hand to leave the Cancel action room at the right edge.
        marginHorizontal: 60,
    },
})
