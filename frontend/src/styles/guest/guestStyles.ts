import { StyleSheet } from "react-native";
import { COLORS, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY, WIDE_COLUMN } from "../theme";

export const guestFarmDetailsStyle = StyleSheet.create({
    // Still used by the owner's Farm details and "How this is estimated"
    screen: {
        flex: 1,
        backgroundColor: '#F3EEE3',
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 12,
    },
    titleBlock: {
        marginBottom: 22,
    },
    farmName: {
        fontSize: 26,
        fontWeight: '700',
        color: '#2E2B26',
    },
    locality: {
        fontSize: 14,
        color: '#8A8578',
        marginTop: 4,
    },
    footer: {
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 16,
        backgroundColor: '#F3EEE3',
    },
    // Roaster Farm details (Figma "FarmDetails · Roaster")
    roasterTitleBlock: {
        gap: 4,
    },
    roasterFarmName: {
        ...TEXT_STYLES.headline,
        color: COLORS.rdText,
    },
    ownerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 4,
    },
    ownerText: {
        flexShrink: 1,
    },
    // Contact and View trees side by side; stacked when a large font can't fit both
    footerRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    footerAction: {
        flexGrow: 1,
        flexBasis: 130,
    },
    footerPrimary: {
        flexGrow: 2,
        flexBasis: 200,
    },
    codeChip: {
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        borderRadius: RD_SHAPE.chip,
        paddingHorizontal: 8,
        paddingVertical: 2,
    },
    codeChipLabel: {
        ...TEXT_STYLES.tag,
        color: COLORS.rdText,
    },
    latestRow: {
        minHeight: 72,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
    },
    viewAll: {
        flex: 1,
    },
    rowPressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
    // The owner's "Edit" in the top bar
    barAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: 48,
        paddingHorizontal: 12,
    },
    // Several actions in the top bar (Export and Edit, Delete and Edit)
    barActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    barIconAction: {
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    barActionLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
    latestKg: {
        ...TEXT_STYLES.figure,
        color: COLORS.rdHarvest,
    },
})
/** Coffee farms, the roaster's start screen (Figma "Start · Coffee farms"). */
export const guestFarmListStyles = StyleSheet.create({
    // The bar that stays at the top: the wordmark and Owner sign in
    appBar: {
        minHeight: 64,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingHorizontal: RD_SHAPE.gutter,
        paddingVertical: 8,
        backgroundColor: COLORS.rdShell,
    },
    intro: {
        gap: 8,
        paddingTop: 8,
    },
    // Opaque, so the cards scrolling under it don't show through
    stickyFilters: {
        gap: 8,
        paddingTop: 12,
        paddingBottom: 12,
        backgroundColor: COLORS.rdSurface,
    },
    results: {
        gap: 12,
        paddingBottom: 16,
    },
    wordmark: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: 20,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.rdWordmark,
    },
    headline: {
        ...TEXT_STYLES.headline,
        color: COLORS.rdText,
    },
    body: {
        ...WIDE_COLUMN,
        paddingHorizontal: RD_SHAPE.gutter,
        paddingTop: 8,
        gap: 12,
    },
    sectionTitle: {
        ...TEXT_STYLES.titleMedium,
        color: COLORS.rdText,
        marginTop: 4,
    },
    footnote: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdTextSecondary,
    },
    emptyResult: {
        gap: 8,
        paddingVertical: 8,
    },
    clearLink: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
});
