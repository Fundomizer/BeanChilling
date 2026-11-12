import { Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { ProgressTally } from '../common/EmptyState';
import FarmsMapPreview from '../roaster/FarmsMapPreview';
import { FarmWithSummary } from '../../hooks/useOwnerFarms';
import { HarvestRecord } from '../../types/HarvestTypes';
import { estimateProgress, estimateTallyLabel } from '../../utils/estimateProgress';
import { Variety, pickedSoFarOf } from '../../utils/harvestSeasons';
import { toIsoDate } from '../../utils/isoDate';
import { codeTail } from '../../utils/codeTail';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS } from '../../styles/theme';
import { homeStyles as styles } from '../../styles/dashboard/dashboardScreenStyle';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const VARIETIES: { key: Variety; name: string; color: string }[] = [
    { key: 'arabica', name: 'Arabica', color: COLORS.rdArabica },
    { key: 'robusta', name: 'Robusta', color: COLORS.rdRobusta },
]

export function count(value: string | number | null | undefined): number {
    return Number(String(value ?? '').replace(/,/g, '')) || 0
}

/** "May 2027" from an ISO date. */
export function monthYear(iso: string): string {
    return `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
}

interface OwnerFarmCardProps {
    entry: FarmWithSummary;
    records: HarvestRecord[];
    onOpenFarm: () => void;
    onOpenMap: () => void;
    onHowEstimated: () => void;
    onAddPastHarvest: () => void;
}

/**
 * One of the owner's farms on the Farms tab (Figma 579:1157): its map, name,
 * trees by variety, and for each variety what has been picked this season
 * against what is expected ("60 kg of 140–170 kg"). Until the farm has 2
 * seasons, the tally of seasons added and "Add a past harvest".
 */
export default function OwnerFarmCard({ entry, records, onOpenFarm, onOpenMap, onHowEstimated, onAddPastHarvest }: OwnerFarmCardProps) {
    const { farm, summary } = entry
    const trees = count(farm.treeCount)
    const arabica = count(farm.arabicaCount)
    const robusta = count(farm.robustaCount)
    const arabicaShare = arabica + robusta ? arabica / (arabica + robusta) : 0.5
    const today = toIsoDate(new Date())
    const estimated = VARIETIES.flatMap((variety) => {
        const estimate = summary?.by_variety?.[variety.key]?.estimate
        return estimate?.status === 'estimated' ? [{ ...variety, estimate }] : []
    })
    const waiting = estimateProgress(summary?.estimate)
    const lastEnd = estimated.map((v) => v.estimate.expected_end).sort().pop()

    return (
        <View style={styles.farmCard}>
            {farm.coordinates && (
                <FarmsMapPreview
                    farms={[farm]}
                    onViewMap={onOpenMap}
                    viewLabel="Trees on map"
                    accessibilityLabel={`${farm.name} trees on map`}
                />
            )}
            <Pressable
                onPress={onOpenFarm}
                accessibilityRole="button"
                style={({ pressed }) => [styles.farmInfo, pressed && styles.pressed]}
            >
                <View style={styles.farmNameRow}>
                    <Text style={styles.farmName} numberOfLines={2}>
                        {farm.name}
                        {farm.code ? <Text style={roasterStyles.codeSuffix}>{codeTail(farm.code)}</Text> : null}
                    </Text>
                    <MaterialDesignIcons name="chevron-right" size={22} color={COLORS.rdPrimary} />
                </View>
                <View style={styles.treeRow}>
                    <Text style={styles.treeTotal}>{`${trees.toLocaleString()} ${trees === 1 ? 'tree' : 'trees'}`}</Text>
                    {trees > 0 && VARIETIES.map((variety) => (
                        <View key={variety.key} style={styles.treeRow}>
                            <View style={[styles.dot, { backgroundColor: variety.color }]} />
                            <Text style={styles.treeVariety}>{`${variety.name} ${(variety.key === 'arabica' ? arabica : robusta).toLocaleString()}`}</Text>
                        </View>
                    ))}
                </View>
            </Pressable>

            {estimated.length > 0 ? (
                // Each variety: picked this season against the low end of its estimate
                <Pressable onPress={onOpenFarm} accessibilityRole="button" style={styles.estimateBlock}>
                    {estimated.map(({ key, name, color, estimate }) => {
                        const picked = pickedSoFarOf(records, farm.id, today, key, arabicaShare) ?? 0
                        return (
                            <View key={key} style={styles.varietyBarRow}>
                                <View style={styles.varietyBarName}>
                                    <View style={[styles.dot, { backgroundColor: color }]} />
                                    <Text style={styles.varietyBarLabel}>{name}</Text>
                                </View>
                                <View style={[styles.estimateTrack, styles.varietyTrack]}>
                                    <View style={[styles.estimateFill, { backgroundColor: color, width: `${Math.min((picked / Math.max(estimate.low_kg, 1)) * 100, 100)}%` }]} />
                                </View>
                                <Text style={styles.estimateText}>
                                    <Text style={styles.estimatePicked}>{`${Math.round(picked).toLocaleString()} kg`}</Text>
                                    {` of ${estimate.low_kg}–${estimate.high_kg} kg`}
                                </Text>
                            </View>
                        )
                    })}
                    {lastEnd && <Text style={styles.estimateText}>{`Picked this season · expected by ${monthYear(lastEnd)}`}</Text>}
                </Pressable>
            ) : waiting ? (
                <View style={styles.estimateBlock}>
                    <Pressable onPress={onHowEstimated} accessibilityRole="button" accessibilityHint="Explains the harvest estimate">
                        <ProgressTally done={waiting.finished} total={waiting.needed} label={estimateTallyLabel(waiting)} />
                    </Pressable>
                    <Pressable onPress={onAddPastHarvest} accessibilityRole="button" hitSlop={8} style={styles.pastHarvestLink}>
                        <Text style={styles.linkLabel}>Add a past harvest</Text>
                        <MaterialDesignIcons name="chevron-right" size={18} color={COLORS.rdPrimary} />
                    </Pressable>
                </View>
            ) : null}
        </View>
    )
}
