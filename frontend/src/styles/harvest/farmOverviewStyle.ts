import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, READABLE_COLUMN } from '../theme';

/** The Harvest tab and Harvest records (Figma "Harvest · Farm Overview", "HarvestRecords"). */
export const harvestStyles = StyleSheet.create({
    body: {
        ...READABLE_COLUMN,
        padding: RD_SHAPE.gutter,
        paddingTop: 8,
        paddingBottom: 32,
        gap: 12,
    },
    list: {
        ...READABLE_COLUMN,
        padding: RD_SHAPE.gutter,
        paddingTop: 8,
        gap: 12,
    },
    barIcon: {
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    yieldRow: {
        gap: 8,
    },
    yieldLabels: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    yieldName: {
        flex: 1,
    },
    yieldKg: {
        flexShrink: 0,
        maxWidth: '50%',
        ...TEXT_STYLES.labelMedium,
        fontWeight: '700',
        color: COLORS.rdText,
    },
    track: {
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdContainerHigh,
        overflow: 'hidden',
    },
    fill: {
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdHarvest,
    },
    snackbar: {
        backgroundColor: COLORS.rdSurfaceInverse,
    },
    emptyRow: {
        padding: 16,
    },
})
