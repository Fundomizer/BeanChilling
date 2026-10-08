import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** The close affordance is a circle, so its radius is derived from the box. */
const CLOSE_BUTTON_SIZE = 30;

/**
 * The sheet that names a tree once a pin has been dropped: the map dims behind
 * it, and the form itself runs variety, name, the pin's coordinates, then the
 * planting date, each under its own small label.
 *
 * The boxes here sit a step tighter than COMPONENT_STYLES.softBorderRadius (16)
 * and no token carries 12, so those radii stay literal rather than being rounded
 * up onto a near neighbour.
 */
export const addTreeSheetStyles = StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: COLORS.imageScrim,
    },
    // Only the exposed map above the sheet dismisses it
    backdropTouchable: {
        flex: 1,
    },
    sheet: {
        backgroundColor: COLORS.mapCanvas,
        borderTopLeftRadius: COMPONENT_STYLES.panelBorderRadius,
        borderTopRightRadius: COMPONENT_STYLES.panelBorderRadius,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 28,
        // Never taller than the screen: past this the fields scroll (see
        // `scroll`) while the header and Save stay put
        maxHeight: '92%',
    },
    scroll: {
        flexGrow: 0,
        flexShrink: 1,
    },
    scrollContent: {
        paddingBottom: 8,
    },
    footer: {
        paddingTop: 10,
        gap: 8,
    },
    waitingText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.mutedInk,
        textAlign: 'center',
    },
    dragHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.imagePlaceholder,
        marginBottom: 14,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    title: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.medium,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.inkText,
    },
    closeButton: {
        width: CLOSE_BUTTON_SIZE,
        height: CLOSE_BUTTON_SIZE,
        borderRadius: CLOSE_BUTTON_SIZE / 2,
        backgroundColor: COLORS.tintedFill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.cardBorder,
        marginBottom: 16,
    },
    label: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.inkText,
        marginBottom: 8,
    },
    labelOptional: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.regular,
        // A step lighter than mutedInk so "(optional)" recedes behind the
        // label it qualifies
        color: COLORS.faintInk,
    },
    suggestionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    suggestionText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.mutedInk,
        marginBottom: 12,
    },
    errorText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.dangerInk,
        marginBottom: 12,
    },
    typeRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 18,
    },
    typeButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    typeButtonArabicaSelected: {
        backgroundColor: COLORS.arabicaGreenDeep,
    },
    // COLORS.amber is the palette's Robusta tint, the role this button plays
    typeButtonRobustaSelected: {
        backgroundColor: COLORS.amber,
    },
    typeButtonUnselected: {
        backgroundColor: COLORS.tintedFill,
    },
    typeLabelSelected: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.onTabBar,
    },
    typeLabelUnselected: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.unpickedOption,
    },
    /**
     * Paper keeps only fontSize, fontWeight, lineHeight, height, backgroundColor
     * and textAlign from this style and puts the rest on the container, so a
     * fontFamily here would never reach the typed text - that face comes from
     * PAPER_THEME. Left off rather than added as decoration.
     */
    input: {
        backgroundColor: COLORS.mapCanvas,
        marginBottom: 16,
    },
    inputOutline: {
        borderColor: COLORS.imagePlaceholder,
        borderRadius: 12,
    },
    coordBox: {
        backgroundColor: COLORS.tintedFill,
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 14,
        marginBottom: 16,
    },
    // Matches PhotoSlot's own invalid treatment, for the same "missing before
    // saving" moment
    coordBoxInvalid: {
        borderWidth: 2,
        borderColor: COLORS.dangerInk,
    },
    coordRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    // Monospaced so the two coordinate figures line up under each other
    coordText: {
        fontFamily: TYPOGRAPHY.monoFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.arabicaGreen,
    },
    // The place name under the raw coordinate figure, once reverse-geocoded
    coordAddressText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.mutedInk,
        marginTop: 2,
    },
    linkText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.arabicaGreen,
    },
    dateBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.tintedFill,
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 14,
        marginBottom: 6,
    },
    dateText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.inkText,
    },
    datePlaceholder: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.faintInk,
    },
    hintText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.mutedInk,
        marginBottom: 22,
    },
    saveButton: {
        // A pill at this height; COMPONENT_STYLES.pillBorderRadius (15) would
        // square the ends off, so the radius stays literal
        borderRadius: 26,
        // Deeper than anything else in the map palette, so the commit action
        // carries more weight than the chips around it
        backgroundColor: COLORS.commitSurface,
    },
    // The fill above would otherwise look identical while it can't be pressed
    saveButtonDisabled: {
        opacity: COMPONENT_STYLES.disabledOpacity,
    },
    saveButtonContent: {
        paddingVertical: 6,
    },
    saveButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.lead,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.onTabBar,
    },
})
