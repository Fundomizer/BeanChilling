import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { HarvestSummaryDto, formatExpectedPeriod, greenRange } from '../../services/harvest/getHarvestSummary';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { formatSeasonSpan } from '../../utils/formatHarvestDate';

interface HarvestEstimateCardProps {
    summary: HarvestSummaryDto;
    onHowEstimated: () => void;
    /** The owner's own farm: offers logging an earlier season's harvest. */
    onAddPastHarvest?: () => void;
}

/**
 * The roaster's "Harvest estimate" card (Figma "FarmDetails · Roaster"): the
 * expected period and yield range, the last season against the estimate as
 * two bars, and the way into "How this is estimated". The owner's Farm details
 * keeps the list form of the same numbers (HarvestEstimateGroup).
 */
export default function HarvestEstimateCard({ summary, onHowEstimated, onAddPastHarvest }: HarvestEstimateCardProps) {
    const estimate = summary.estimate

    if (estimate.status !== 'estimated') {
        const seasons = estimate.closed_seasons
        const recorded = seasons === 0
            ? 'This farm has no recorded harvests from a finished season yet.'
            : `This farm has recorded harvests from ${seasons} ${seasons === 1 ? 'season' : 'seasons'}.`
        const missing = Math.max(estimate.seasons_needed - seasons, 1)
        return (
            <View style={roasterStyles.card}>
                <View style={styles.body}>
                    <Text style={roasterStyles.titleSmall}>
                        {`Not enough data yet · ${missing} more ${missing === 1 ? 'season' : 'seasons'} needed`}
                    </Text>
                    <Text style={roasterStyles.bodySecondary}>
                        {onAddPastHarvest
                            ? `${recorded} An estimate needs harvests from at least ${estimate.seasons_needed} seasons. `
                                + 'If you have records from earlier years, add them to get an estimate now.'
                            : `${recorded} An estimate needs harvests from at least ${estimate.seasons_needed} seasons, `
                                + 'so no harvest period or yield is shown. Recorded harvests and tree counts are below.'}
                    </Text>
                </View>
                {onAddPastHarvest && (
                    <Pressable
                        onPress={onAddPastHarvest}
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.link, pressed && styles.linkPressed]}
                    >
                        <Text style={styles.linkLabel}>Add a past harvest</Text>
                        <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdPrimary} />
                    </Pressable>
                )}
            </View>
        )
    }

    const seasons = summary.seasons ?? []
    const last = seasons[seasons.length - 1]
    const totals = seasons.map((season) => `${season.start.slice(0, 4)}: ${Math.round(season.total_kg)} kg`).join(', ')
    // Both bars share one scale, so the estimate reads against the last season
    const scale = Math.max(estimate.high_kg, estimate.last_season_kg) || 1
    const lastKg = Math.round(estimate.last_season_kg)
    const green = greenRange(estimate)

    return (
        <View style={roasterStyles.card}>
            <View style={styles.body}>
                <View style={styles.badge}>
                    <Text style={styles.badgeLabel}>Illustrative estimate</Text>
                </View>

                <View>
                    <Text style={roasterStyles.bodySecondary}>Expected harvest period</Text>
                    <Text style={styles.period}>{formatExpectedPeriod(estimate.expected_start, estimate.expected_end)}</Text>
                    <Text style={roasterStyles.bodySecondary}>
                        {last
                            ? `Same months as the last season (${formatSeasonSpan(last.start, last.end, true)}), one year later.`
                            : 'Same months as the last season, one year later.'}
                    </Text>
                </View>

                <View>
                    <Text style={roasterStyles.bodySecondary}>Estimated yield (fresh cherry)</Text>
                    <Text style={styles.figure}>{`${estimate.low_kg} – ${estimate.high_kg} kg`}</Text>
                    {green && (
                        <Text style={styles.green}>
                            {`${green} (approx., about ${estimate.cherry_to_green_ratio ?? 5.5} kg cherry per kg green)`}
                        </Text>
                    )}
                    <Text style={roasterStyles.bodySecondary}>
                        {totals
                            ? `Lowest to highest season total so far (${totals}). An estimate, not a recorded figure.`
                            : 'Lowest to highest season total so far. An estimate, not a recorded figure.'}
                    </Text>
                </View>

                <View style={styles.bars}>
                    <View style={styles.barBlock}>
                        <View style={styles.barLabels}>
                            <Text style={roasterStyles.bodySecondary}>Last season · recorded</Text>
                            <Text style={styles.barValue}>{`${lastKg} kg`}</Text>
                        </View>
                        <View style={styles.track}>
                            <View style={[styles.fill, { width: `${(estimate.last_season_kg / scale) * 100}%` }]} />
                        </View>
                    </View>
                    <View style={styles.barBlock}>
                        <View style={styles.barLabels}>
                            <Text style={roasterStyles.bodySecondary}>Next season · estimate</Text>
                            <Text style={styles.barValue}>{`${estimate.low_kg} – ${estimate.high_kg} kg`}</Text>
                        </View>
                        <View style={styles.track}>
                            <View
                                style={[
                                    styles.range,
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
        ...TEXT_STYLES.figure,
        color: COLORS.rdHarvest,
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
        ...TEXT_STYLES.labelMedium,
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
    // The estimate is a range, not a figure, so it is drawn as a dashed band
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
