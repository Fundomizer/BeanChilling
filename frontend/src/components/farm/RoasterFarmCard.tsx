import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useResource } from '../../hooks/useResource';
import { getHarvestSummary, greenRange } from '../../services/harvest/getHarvestSummary';
import { processingLabel } from '../../constants/processingMethods';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { Farm } from '../../types/FarmTypes';
import { farmComposition } from '../../utils/farmComposition';
import { formatLongDate } from '../../utils/formatHarvestDate';
import { getLocality } from '../../utils/getLocality';
import { codeTail } from '../../utils/codeTail';

interface RoasterFarmCardProps {
    farm: Farm;
    onPress: () => void;
    /** The owner's My farms leaves the tree line to Farm details. */
    showTrees?: boolean;
}

/**
 * A farm on Coffee farms and on the owner's My farms (Figma "FarmCard v2"): where it
 * is, what grows there, and its latest harvest with the estimate for the next.
 * The harvest lines come from the farm's public harvest summary, the same
 * figures its Farm details shows.
 */
export default function RoasterFarmCard({ farm, onPress, showTrees = true }: RoasterFarmCardProps) {
    const fetchSummary = useCallback((signal?: AbortSignal) => getHarvestSummary(farm.id, signal), [farm.id])
    const { data: summary } = useResource(fetchSummary, 'Could not load harvests')

    const place = farm.address ? getLocality(farm.address) : 'No address set'
    const estimate = summary?.estimate
    const green = estimate ? greenRange(estimate) : null
    // Varieties and processing in one line, e.g. "Typica, Catimor · Washed"
    const buying = [farm.varieties.join(', '), farm.processingMethods.map(processingLabel).join(', ')]
        .filter(Boolean).join(' · ')

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${farm.name}, open farm details`}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        >
            <View style={styles.titleRow}>
                <Text style={styles.name} numberOfLines={2}>
                    {farm.name}
                    {farm.code ? <Text style={roasterStyles.codeSuffix}>{codeTail(farm.code)}</Text> : null}
                </Text>
                <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />
            </View>

            {farm.forSale && (
                <View style={styles.saleChip}>
                    <MaterialDesignIcons name="tag-outline" size={16} color={COLORS.rdOnPrimary} />
                    <Text style={styles.saleLabel}>For sale</Text>
                </View>
            )}

            <View>
                <Text style={roasterStyles.bodySecondary}>{farm.code ? `${farm.code} · ${place}` : place}</Text>
                {showTrees && (
                    <Text style={roasterStyles.bodyText}>
                        {farmComposition(farm.treeCount, farm.arabicaCount, farm.robustaCount)}
                    </Text>
                )}
                {buying || farm.altitude ? (
                    <Text style={roasterStyles.bodySecondary}>
                        {[buying, farm.altitude ? `${Number(farm.altitude).toLocaleString()} m` : ''].filter(Boolean).join(' · ')}
                    </Text>
                ) : null}
            </View>

            <View style={styles.harvestBlock}>
                <Text style={roasterStyles.sectionLabel}>Latest recorded harvest</Text>
                <Text style={roasterStyles.titleSmall}>
                    {summary?.latest_harvest
                        ? `${formatLongDate(summary.latest_harvest.harvest_date)} · ${summary.latest_harvest.quantity_kg} kg`
                        : summary ? 'No harvests recorded yet' : ' '}
                </Text>
                {estimate && (estimate.status === 'estimated' ? (
                    <Text style={[styles.estimate, styles.estimateReady]}>
                        {`Est. next harvest ${estimate.low_kg}–${estimate.high_kg} kg cherry`
                            + `${green ? `, ${green.replace('≈ ', '≈')}` : ''} (illustrative)`}
                    </Text>
                ) : (
                    <Text style={styles.estimate}>Not enough data to estimate the next harvest yet</Text>
                ))}
            </View>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.rdCard,
        borderRadius: RD_SHAPE.card,
        padding: 16,
        gap: 12,
    },
    pressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    name: {
        ...TEXT_STYLES.titleMedium,
        flex: 1,
        color: COLORS.rdText,
    },
    saleChip: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: RD_SHAPE.chip,
        backgroundColor: COLORS.rdPrimary,
    },
    saleLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdOnPrimary,
    },
    harvestBlock: {
        paddingTop: 4,
    },
    estimate: {
        fontFamily: TEXT_STYLES.labelSmall.fontFamily,
        fontSize: 13,
        lineHeight: 18,
        fontWeight: '600',
        color: COLORS.rdTextSecondary,
    },
    estimateReady: {
        color: COLORS.rdEstimateAmber,
    },
})
