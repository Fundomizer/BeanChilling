import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useResource } from '../../hooks/useResource';
import { getHarvestSummary } from '../../services/harvest/getHarvestSummary';
import { processingLabel } from '../../constants/processingMethods';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { Farm } from '../../types/FarmTypes';
import { farmComposition } from '../../utils/farmComposition';
import { formatLongDate } from '../../utils/formatHarvestDate';
import { getLocality } from '../../utils/getLocality';
import { estimateProgress, estimateWaitingLine } from '../../utils/estimateProgress';
import { codeTail } from '../../utils/codeTail';

interface RoasterFarmCardProps {
    farm: Farm;
    onPress: () => void;
    /** The owner's My farms leaves the tree line to Farm details. */
    showTrees?: boolean;
    /**
     * The variety the roaster filtered by (Robe, Nov 12): the card then sums
     * up that variety only, from the kg logged for it (older records are split
     * by tree count on the server).
     */
    variety?: 'arabica' | 'robusta' | null;
}

const VARIETY_NAME = { arabica: 'Arabica', robusta: 'Robusta' } as const

function count(value: string | number | null | undefined): number {
    return Number(String(value ?? '').replace(/,/g, '')) || 0
}

/**
 * A farm on Coffee farms and on the owner's My farms (Figma "FarmCard v2"): where it
 * is, what grows there, and its latest harvest with the estimate for the next.
 * The harvest lines come from the farm's public harvest summary, the same
 * figures its Farm details shows.
 */
export default function RoasterFarmCard({ farm, onPress, showTrees = true, variety = null }: RoasterFarmCardProps) {
    const fetchSummary = useCallback((signal?: AbortSignal) => getHarvestSummary(farm.id, signal), [farm.id])
    const { data: summary } = useResource(fetchSummary, "Couldn't load harvests")

    const place = farm.address ? getLocality(farm.address) : 'No address set'
    const total = count(farm.treeCount)
    const varietyTrees = variety ? count(variety === 'arabica' ? farm.arabicaCount : farm.robustaCount) : 0
    // Filtered: that variety's own harvest figures (Robe, Nov 12)
    const picked = variety ? summary?.by_variety?.[variety] : null
    const latest = variety ? picked?.latest_harvest ?? null : summary?.latest_harvest ?? null
    const estimate = variety ? picked?.estimate : summary?.estimate
    // Varieties and processing in one line, e.g. "Typica, Catimor · Washed"
    const profile = [farm.varieties.join(', '), farm.processingMethods.map(processingLabel).join(', ')]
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


            <View>
                <Text style={roasterStyles.bodySecondary}>{place}</Text>
                {showTrees && (
                    <Text style={roasterStyles.bodyText}>
                        {variety
                            ? `${varietyTrees.toLocaleString()} ${VARIETY_NAME[variety]} ${varietyTrees === 1 ? 'tree' : 'trees'} of ${total.toLocaleString()}`
                            : farmComposition(farm.treeCount, farm.arabicaCount, farm.robustaCount)}
                    </Text>
                )}
                {profile ? (
                    <Text style={roasterStyles.bodySecondary}>{profile}</Text>
                ) : null}
            </View>

            <View style={styles.harvestBlock}>
                <Text style={roasterStyles.sectionLabel}>{variety ? `Latest ${VARIETY_NAME[variety]} harvest` : 'Latest recorded harvest'}</Text>
                <Text style={roasterStyles.titleSmall}>
                    {latest
                        ? `${formatLongDate(latest.harvest_date)} · ${latest.quantity_kg.toLocaleString()} kg`
                        : summary ? 'No harvests recorded yet' : ' '}
                </Text>
                {estimate && (estimate.status === 'estimated' ? (
                    <Text style={[styles.estimate, styles.estimateReady]}>
                        {`Next harvest: est. ${estimate.low_kg}–${estimate.high_kg} kg${variety ? ` ${VARIETY_NAME[variety]}` : ''}`}
                    </Text>
                ) : (
                    <Text style={styles.estimate}>{estimateWaitingLine(estimateProgress(estimate)!)}</Text>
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
