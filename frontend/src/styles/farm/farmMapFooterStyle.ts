import { StyleSheet } from 'react-native';
import { COLORS, TEXT_STYLES, TYPOGRAPHY } from '../theme';

/**
 * The map's bottom bar: three tree figures on the left, the Trees button
 * pinned to the right by the row's auto margin.
 */
export const farmMapFooterStyles = StyleSheet.create({
    footer: {
        backgroundColor: COLORS.mapCanvas,
        borderTopWidth: 1,
        // #EAE3D4 is 2 units off COLORS.cardBorder (#E8E0D4) but is the same
        // hairline role, so it's adopted rather than kept as a one-off hex.
        borderTopColor: COLORS.cardBorder,
        paddingVertical: 14,
        paddingHorizontal: 18,
    },
    // Wraps under a large font so the Trees button moves down instead of off
    // the screen's edge (QA 2026-11-09, U7).
    statsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        rowGap: 8,
    },
    statItem: {
        alignItems: 'flex-start',
        marginRight: 14,
    },
    statDivider: {
        width: 1,
        height: 28,
        // Same 2-units-off adoption as footer.borderTopColor above.
        backgroundColor: COLORS.cardBorder,
        marginRight: 14,
    },
    // One shared value style; the tint per variety is applied at the call
    // site the way FarmCard's STATS array tints its variety counts.
    statValue: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.subhead,
        fontWeight: TYPOGRAPHY.weights.bold,
        color: COLORS.inkText,
    },
    statLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.small,
        color: COLORS.faintInk,
        // No TYPOGRAPHY.tracking token matches either (wide/wider are
        // 0.8/1.2) - kept literal for the same reason.
        letterSpacing: 0.2,
    },
    editButton: {
        marginLeft: 'auto',
        // Renders as a full pill given this button's compact height, but
        // it isn't COMPONENT_STYLES.pillBorderRadius (15) - that token is
        // sized for a different button and would tighten these corners.
        borderRadius: 24,
        backgroundColor: COLORS.commitSurface,
    },
    editButtonContent: {
        paddingVertical: 2,
        paddingHorizontal: 4,
    },
    editButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        // White text sitting on the button's solid maroon fill.
        color: COLORS.onTabBar,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
    },
    // A roaster's map footer only (thesis Figure 33) -- a second, quieter
    // row below the tree stats, same hairline treatment as statDivider.
    harvestRow: {
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: COLORS.cardBorder,
    },
    harvestLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.small,
        color: COLORS.faintInk,
        letterSpacing: 0.2,
    },
    harvestValue: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.inkText,
        marginTop: 2,
    },
    // Roaster redesign (FarmMapFooter variant="roaster")
    roasterFooter: {
        backgroundColor: COLORS.rdCard,
        borderTopWidth: 1,
        borderTopColor: COLORS.rdBorderSubtle,
        paddingHorizontal: 16,
        paddingTop: 12,
    },
    roasterStat: {
        marginRight: 20,
    },
    roasterValue: {
        ...TEXT_STYLES.tagLarge,
    },
    roasterLabel: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    roasterTrees: {
        marginLeft: 'auto',
    },
    roasterHarvest: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.rdBorderSubtle,
    },
    roasterHarvestLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
    },
    roasterHarvestValue: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdText,
    },
});
