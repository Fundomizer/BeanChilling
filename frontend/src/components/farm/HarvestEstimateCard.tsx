import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { HarvestSummaryDto, formatExpectedPeriod, greenRange } from '../../services/harvest/getHarvestSummary';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY } from '../../styles/theme';
import EmptyState from '../common/EmptyState';
import { estimateProgress, estimateTallyLabel, estimateWaitingDetail, estimateWaitingTitle } from '../../utils/estimateProgress';

const VARIETIES = [
    { key: 'arabica', name: 'Arabica', color: COLORS.rdArabica },
    { key: 'robusta', name: 'Robusta', color: COLORS.rdRobusta },
] as const

interface HarvestEstimateCardProps {
    summary: HarvestSummaryDto;
    onHowEstimated: () => void;
    /** The owner's own farm: offers logging an earlier season's harvest. */
    onAddPastHarvest?: () => void;
    /**
     * The owner's Farm details. Its next-season bar adds a solid part up to
     * the low end (expected for sure) and a tan range, as the Figma draws it;
     * the roaster's keeps the pink dashed range.
     */
    owner?: boolean;
}

/**
 * The roaster's "Harvest estimate" card (Figma "FarmDetails · Roaster"): the
 * expected period and yield range, the last season against the estimate as
 * two bars, and the way into "How this is estimated". The owner's Farm details
 * keeps the list form of the same numbers (HarvestEstimateGroup).
 */
export default function HarvestEstimateCard({ summary, onHowEstimated, onAddPastHarvest, owner = false }: HarvestEstimateCardProps) {
    const estimate = summary.estimate

    if (estimate.status !== 'estimated') {
        const progress = estimateProgress(estimate)!
        return (
            <View style={roasterStyles.card}>
                <EmptyState
                    title={estimateWaitingTitle(progress)}
                    progress={{ done: progress.finished, total: progress.needed, label: estimateTallyLabel(progress) }}
                    detail={estimateWaitingDetail(progress, onAddPastHarvest ? 'owner' : 'roaster')}
                    actions={[
                        ...(onAddPastHarvest ? [{ label: 'Add a past harvest', onPress: onAddPastHarvest }] : []),
                        { label: 'How this is estimated', onPress: onHowEstimated },
                    ]}
                />
            </View>
        )
    }

    // Both bars share one scale, so the estimate reads against the last season
    const scale = Math.max(estimate.high_kg, estimate.last_season_kg) || 1
    const lastKg = Math.round(estimate.last_season_kg)
    const green = greenRange(estimate)

    return (
        <View style={roasterStyles.card}>
            <View style={styles.body}>
                <View style={styles.badge}>
                    <Text style={styles.badgeLabel}>Estimate</Text>
                </View>

                <View>
                    <Text style={roasterStyles.bodySecondary}>Expected harvest period</Text>
                    <Text style={styles.period}>{formatExpectedPeriod(estimate.expected_start, estimate.expected_end)}</Text>
                </View>

                <View>
                    <Text style={roasterStyles.bodySecondary}>Estimated yield (fresh cherry)</Text>
                    <Text style={styles.figure}>{`${estimate.low_kg}–${estimate.high_kg} kg`}</Text>
                    {green && (
                        <Text style={styles.green}>
                            {green}
                        </Text>
                    )}
                </View>

                {/* Each variety's own estimate (Figma redesign, Nov 12) */}
                {VARIETIES.some(({ key }) => summary.by_variety?.[key]) && (
                    <View style={styles.varieties}>
                        {VARIETIES.map(({ key, name, color }) => {
                            const own = summary.by_variety?.[key]
                            if (!own) return null
                            const est = own.estimate
                            return (
                                <View key={key} style={styles.varietyRow}>
                                    <View style={[styles.dot, { backgroundColor: color }]} />
                                    <Text style={[roasterStyles.bodyText, styles.varietyName]}>{name}</Text>
                                    <Text style={est.status === 'estimated' ? styles.varietyRange : roasterStyles.bodySecondary}>
                                        {est.status === 'estimated' ? `${est.low_kg}–${est.high_kg} kg` : 'Not enough seasons yet'}
                                    </Text>
                                </View>
                            )
                        })}
                    </View>
                )}

                <View style={styles.bars}>
                    <View style={styles.barBlock}>
                        <View style={styles.barLabels}>
                            <Text style={roasterStyles.bodySecondary}>Recorded last season</Text>
                            <Text style={owner ? styles.barValueRecorded : styles.barValue}>{`${lastKg} kg`}</Text>
                        </View>
                        <View style={styles.track}>
                            <View style={[styles.fill, { width: `${(estimate.last_season_kg / scale) * 100}%` }]} />
                        </View>
                    </View>
                    <View style={styles.barBlock}>
                        <View style={styles.barLabels}>
                            <Text style={roasterStyles.bodySecondary}>Estimated next season</Text>
                            <Text style={styles.barValue}>{`${estimate.low_kg}–${estimate.high_kg} kg`}</Text>
                        </View>
                        <View style={styles.track}>
                            {/* Solid up to the low end: that much is expected for sure */}
                            {owner && <View style={[styles.sure, { width: `${(estimate.low_kg / scale) * 100}%` }]} />}
                            <View
                                style={[
                                    styles.range,
                                    owner && styles.rangeOwner,
                                    {
                                        left: `${(estimate.low_kg / scale) * 100}%`,
                                        width: `${Math.max(((estimate.high_kg - estimate.low_kg) / scale) * 100, 2)}%`,
                                    },
                                ]}
                            />
                        </View>
                    </View>
                </View>
            </View>

            <Pressable
                onPress={onHowEstimated}
                accessibilityRole="button"
                style={({ pressed }) => [styles.link, pressed && styles.linkPressed]}
            >
                <Text style={styles.linkLabel}>How this is estimated</Text>
                <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdPrimary} />
            </Pressable>
        </View>
    )
}

const styles = StyleSheet.create({
    varieties: { gap: 6 },
    varietyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    varietyName: { flex: 1 },
    varietyRange: { ...TEXT_STYLES.labelLarge, color: COLORS.rdEstimate },
    dot: { width: 10, height: 10, borderRadius: 5 },
    body: {
        padding: 16,
        gap: 16,
    },
    badge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: RD_SHAPE.chip,
        backgroundColor: COLORS.rdHarvest,
    },
    badgeLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdOnPrimary,
    },
    period: {
        ...TEXT_STYLES.titleLarge,
        color: COLORS.rdText,
    },
    figure: {
        fontFamily: TYPOGRAPHY.figureFamily,
        fontSize: 28,
        lineHeight: 35,
        letterSpacing: -0.2,
        fontVariant: ['tabular-nums'],
        color: COLORS.rdEstimate,
    },
    green: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdText,
    },
    bars: {
        gap: 12,
    },
    barBlock: {
        gap: 4,
    },
    barLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    barValue: {
        fontFamily: TYPOGRAPHY.figureSmallFamily,
        fontSize: 15,
        lineHeight: 20,
        color: COLORS.rdEstimate,
    },
    barValueRecorded: {
        fontFamily: TYPOGRAPHY.figureSmallHeavyFamily,
        fontSize: 15,
        lineHeight: 20,
        letterSpacing: 0.3,
        color: COLORS.rdEstimate,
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
        backgroundColor: COLORS.rdEstimate,
    },
    sure: {
        position: 'absolute',
        left: 0,
        top: 0,
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdEstimateSure,
    },
    // The estimate is a range, not a figure, so the low-to-high part is a dashed band
    range: {
        position: 'absolute',
        top: 0,
        height: 8,
        borderRadius: 4,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: COLORS.rdHarvest,
        backgroundColor: COLORS.rdHarvestContainer,
    },
    rangeOwner: {
        borderColor: COLORS.rdEstimate,
        backgroundColor: COLORS.rdEstimateRange,
    },
    link: {
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.rdBorderSubtle,
    },
    linkPressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
    linkLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
})
