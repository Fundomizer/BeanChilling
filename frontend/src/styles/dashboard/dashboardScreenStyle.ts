import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../theme';

/** The owner's Home (Figma "Home · Farm Owner / Farmer"). */
export const homeStyles = StyleSheet.create({
    header: {
        backgroundColor: COLORS.rdShell,
        paddingTop: 16,
        paddingBottom: 24,
        paddingHorizontal: RD_SHAPE.gutter,
    },
    greeting: {
        ...TEXT_STYLES.headline,
        color: COLORS.rdText,
    },
    body: {
        paddingHorizontal: RD_SHAPE.gutter,
        paddingVertical: 8,
        paddingBottom: 32,
        gap: 12,
    },
    pressed: {
        backgroundColor: COLORS.rdContainerHigh,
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
    actions: {
        flexDirection: 'row',
        gap: 12,
    },
    action: {
        flex: 1,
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
        gap: 16,
        paddingLeft: 16,
        paddingRight: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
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
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    seeAllLabel: {
        flex: 1,
    },
})
