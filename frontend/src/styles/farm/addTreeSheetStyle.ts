import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TEXT_STYLES, TYPOGRAPHY } from '../theme';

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
        backgroundColor: COLORS.rdSurface,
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
        color: COLORS.rdTextSecondary,
        textAlign: 'center',
    },
    dragHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.rdBorderSubtle,
        marginBottom: 14,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    title: {
        ...TEXT_STYLES.titleLarge,
        color: COLORS.rdText,
    },
    closeButton: {
        width: CLOSE_BUTTON_SIZE,
        height: CLOSE_BUTTON_SIZE,
        borderRadius: CLOSE_BUTTON_SIZE / 2,
        backgroundColor: COLORS.rdContainerHigh,
        alignItems: 'center',
        justifyContent: 'center',
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.rdBorderSubtle,
        marginBottom: 16,
    },
    label: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdText,
        marginBottom: 8,
    },
    // "* Required. Save tree points out anything that is missing."
    requiredNote: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        marginBottom: 16,
    },
    labelOptional: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.regular,
        // A step lighter than mutedInk so "(optional)" recedes behind the
        // label it qualifies
        color: COLORS.rdTextSecondary,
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
        color: COLORS.rdTextSecondary,
        marginBottom: 12,
    },
    noticeText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.rdText,
        textAlign: 'center',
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
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    // COLORS.rdPrimaryContainer is the palette's Robusta tint, the role this button plays
    typeButtonRobustaSelected: {
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    typeButtonUnselected: {
        backgroundColor: COLORS.rdCard,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
    },
    typeLabelSelected: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdOnPrimaryContainer,
    },
    typeLabelUnselected: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.rdOnPrimaryContainer,
    },
    /**
     * Paper keeps only fontSize, fontWeight, lineHeight, height, backgroundColor
     * and textAlign from this style and puts the rest on the container, so a
     * fontFamily here would never reach the typed text - that face comes from
     * PAPER_THEME. Left off rather than added as decoration.
     */
    input: {
        backgroundColor: COLORS.rdSurface,
        marginBottom: 16,
    },
    inputOutline: {
        borderColor: COLORS.rdBorderSubtle,
        borderRadius: 12,
    },
    coordBox: {
        backgroundColor: COLORS.rdContainerHigh,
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
        ...TEXT_STYLES.tag,
        color: COLORS.rdText,
    },
    // The place name under the raw coordinate figure, once reverse-geocoded
    coordAddressText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.rdTextSecondary,
        marginTop: 2,
    },
    // The note wraps, so the link beside it ("Place pin on map") stays whole
    coordGrow: {
        flex: 1,
        minWidth: 0,
    },
    // The link keeps its full width and never gets squeezed off the row
    coordLink: {
        flexShrink: 0,
    },
    linkText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.rdPrimary,
    },
    dateBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.rdContainerHigh,
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 14,
        marginBottom: 6,
    },
    dateText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.rdText,
    },
    datePlaceholder: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.rdTextSecondary,
    },
    hintText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.rdTextSecondary,
        marginBottom: 22,
    },
    saveButton: {
        // A pill at this height; COMPONENT_STYLES.pillBorderRadius (15) would
        // square the ends off, so the radius stays literal
        borderRadius: 26,
        // Deeper than anything else in the map palette, so the commit action
        // carries more weight than the chips around it
        backgroundColor: COLORS.rdPrimary,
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
    nextButton: {
        borderRadius: 26,
        borderColor: COLORS.rdPrimary,
    },
    nextButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.lead,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.rdPrimary,
    },
    warningText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.dangerInk,
        marginTop: -8,
        marginBottom: 16,
    },
})
