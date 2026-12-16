import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY, READABLE_COLUMN } from '../theme';

/** The owner's Home (Figma "Home · Farm Owner / Farmer"). */
export const homeStyles = StyleSheet.create({
    // The greeting is quiet; the harvest figure below is the loud thing
    // Keeps to the same column as the body, so the greeting lines up with it on a tablet or in landscape
    header: {
        ...READABLE_COLUMN,
        paddingTop: 16,
        paddingBottom: 4,
        paddingHorizontal: RD_SHAPE.gutter,
    },
    greeting: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdTextSecondary,
    },
    body: {
        ...READABLE_COLUMN,
        paddingHorizontal: RD_SHAPE.gutter,
        paddingVertical: 8,
        paddingBottom: 32,
        gap: 12,
    },
    pressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
    hero: {
        gap: 4,
        paddingTop: 8,
        paddingBottom: 12,
    },
    heroPeriod: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 32,
        lineHeight: 41,
        color: COLORS.rdText,
    },
    heroKg: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontVariant: ['tabular-nums'],
        fontSize: 44,
        lineHeight: 56,
        color: COLORS.rdHarvest,
    },
    heroBars: {
        gap: 6,
        paddingTop: 12,
    },
    heroBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    // Label on its own line, the track under it, the value under that
    heroBarStacked: {
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 4,
        paddingBottom: 6,
    },
    heroBarLabel: {
        ...TEXT_STYLES.labelSmall,
        fontWeight: TYPOGRAPHY.weights.regular,
        color: COLORS.rdTextSecondary,
        width: 150,
        // On a narrow phone the label gives way, never the value
        flexShrink: 1,
    },
    heroBarLabelStacked: {
        width: '100%',
    },
    heroTrack: {
        flex: 1,
        alignSelf: 'stretch',
        minWidth: 64,
        height: 6,
        borderRadius: 3,
        backgroundColor: COLORS.rdContainerHigh,
        overflow: 'hidden',
    },
    heroFill: {
        height: 6,
        borderRadius: 3,
        backgroundColor: COLORS.rdHarvest,
    },
    // Solid up to the low end of the estimate: that much is expected for sure
    heroSure: {
        position: 'absolute',
        left: 0,
        top: 0,
        height: 6,
        borderRadius: 3,
        backgroundColor: COLORS.rdHarvestSure,
    },
    heroRange: {
        position: 'absolute',
        top: 0,
        height: 6,
        borderRadius: 3,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: COLORS.rdHarvest,
        backgroundColor: COLORS.rdHarvestContainer,
    },
    // One fixed column for both rows, so the two bars end at the same point
    // whatever the figures are
    heroBarValue: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdText,
        width: 84,
        flexShrink: 0,
        textAlign: 'right',
    },
    heroBarValueStacked: {
        width: '100%',
    },
    heroFarm: {
        paddingTop: 12,
        gap: 2,
    },
    heroFarmName: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
        paddingRight: 32,
    },
    heroChevron: {
        position: 'absolute',
        right: 0,
        top: 10,
    },
    pressedText: {
        opacity: 0.6,
    },
    line: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: 52,
        paddingVertical: 10,
    },
    lineRule: {
        borderTopWidth: 1,
        borderTopColor: COLORS.rdBorderSubtle,
    },
    lineLabel: {
        ...TEXT_STYLES.bodyLarge,
        color: COLORS.rdText,
        flex: 1,
    },
    lineValue: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdText,
    },
    activityDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginTop: 2,
    },
    latestCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
    },
    latestText: {
        flex: 1,
        gap: 2,
    },
    illustrative: {
        ...TEXT_STYLES.body,
        color: COLORS.rdHarvest,
    },
    section: {
        gap: 8,
    },
    stats: {
        flexDirection: 'row',
        gap: 8,
    },
    stat: {
        flex: 1,
        gap: 4,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
    },
    statLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statLabel: {
        flex: 1,
    },
    figure: {
        ...TEXT_STYLES.figure,
        color: COLORS.rdText,
    },
    activityRow: {
        // At least 72 tall; taller when a large font size wraps the text
        minHeight: 72,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 4,
        paddingRight: 4,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.rdBorderSubtle,
    },
    activityText: {
        flex: 1,
        gap: 2,
    },
    seeAll: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 4,
        paddingVertical: 12,
    },
    seeAllLabel: {
        flex: 1,
    },
    // Redesign (Nov 11): summary cards, farm cards, the draft banner and
    // the first-farm setup card
    summaryRow: {
        flexDirection: 'row',
        gap: 8,
    },
    summaryCard: {
        flex: 1,
        minHeight: 88,
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
    },
    summaryFigure: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 28,
        lineHeight: 36,
        color: COLORS.rdText,
    },
    summaryFigureHarvest: {
        color: COLORS.rdHarvest,
    },
    summaryUnit: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdHarvest,
    },
    summaryLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 4,
    },
    summaryLabel: {
        ...TEXT_STYLES.body,
        flexShrink: 1,
        color: COLORS.rdTextSecondary,
    },
    farmCard: {
        borderRadius: RD_SHAPE.card,
        overflow: 'hidden',
        backgroundColor: COLORS.rdCard,
    },
    farmInfo: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 4,
        gap: 4,
    },
    farmNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    farmName: {
        ...TEXT_STYLES.titleSmall,
        flex: 1,
        color: COLORS.rdPrimary,
    },
    treeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 6,
    },
    treeTotal: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdText,
        marginRight: 6,
    },
    treeVariety: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        marginRight: 6,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    estimateBlock: {
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 14,
        gap: 6,
    },
    estimateTrack: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: COLORS.rdContainerHigh,
    },
    estimateFill: {
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdRobusta,
    },
    estimateTextRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        columnGap: 12,
    },
    estimateText: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    estimatePicked: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdHarvest,
    },
    // Farms tab (Figma 579:1157): one bar per variety
    varietyBarRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        columnGap: 10,
        rowGap: 4,
    },
    varietyBarName: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        width: 78,
    },
    varietyBarLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdText,
    },
    varietyTrack: {
        flex: 1,
        minWidth: 80,
    },
    // Home (Figma 580:6): the map fills the screen, the rest floats on it
    mapHome: {
        flex: 1,
        backgroundColor: COLORS.rdContainerHigh,
    },
    floatingTop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 12,
        gap: 10,
    },
    summaryPanel: {
        padding: 12,
        gap: 8,
        borderRadius: 20,
        backgroundColor: COLORS.rdSurface,
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.14,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 2 },
    },
    summaryGreeting: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdText,
    },
    summaryCardOnMap: {
        minHeight: 76,
        paddingVertical: 10,
    },
    mapToolsRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 12,
    },
    hintPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: COLORS.rdCard,
        elevation: 2,
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
        flexShrink: 1,
    },
    hintText: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdText,
        flexShrink: 1,
    },
    mapTools: {
        gap: 12,
        alignItems: 'flex-end',
    },
    mapToolGroup: {
        borderRadius: 14,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdCard,
        overflow: 'hidden',
    },
    mapTool: {
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    mapToolRound: {
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdCard,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheet: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 10,
        gap: 12,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: COLORS.rdCard,
        elevation: 8,
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -2 },
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.rdBorder,
    },
    sheetTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    sheetTitle: {
        ...TEXT_STYLES.body,
        flex: 1,
        color: COLORS.rdText,
    },
    sheetVarieties: {
        flexDirection: 'row',
        gap: 12,
    },
    sheetVariety: {
        flex: 1,
        gap: 2,
    },
    sheetVarietyLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    sheetFigure: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 24,
        lineHeight: 32,
        color: COLORS.rdHarvest,
    },
    sheetFigureWaiting: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdTextSecondary,
        paddingVertical: 6,
    },
    sheetNote: {
        ...TEXT_STYLES.body,
        fontSize: 12,
        lineHeight: 16,
        color: COLORS.rdTextSecondary,
    },
    pastHarvestLink: {
        alignSelf: 'flex-end',
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
    },
    linkLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdPrimary,
    },
    draftBanner: {
        padding: 16,
        gap: 12,
        borderRadius: RD_SHAPE.card,
        borderWidth: 1,
        borderColor: COLORS.rdWarningBorder,
        backgroundColor: COLORS.rdWarningContainer,
    },
    draftHead: {
        flexDirection: 'row',
        gap: 10,
    },
    draftText: {
        flex: 1,
    },
    draftActions: {
        flexDirection: 'row',
        gap: 8,
    },
    setupCard: {
        padding: 20,
        gap: 12,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
    },
    setupTitle: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 24,
        lineHeight: 32,
        color: COLORS.rdText,
    },
    setupStep: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    setupNumber: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    setupNumberFirst: {
        backgroundColor: COLORS.rdPrimary,
    },
    setupNumberText: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdPrimary,
    },
    setupNumberTextFirst: {
        color: COLORS.rdOnPrimary,
    },
})
