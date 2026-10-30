import { Pressable, StyleSheet, Text } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { InfoGroup, InfoRow } from '../forms/InfoGroup';
import { HarvestSummaryDto, formatExpectedPeriod } from '../../services/harvest/getHarvestSummary';
import { formatHarvestDate } from '../../utils/formatHarvestDate';

interface HarvestEstimateGroupProps {
    summary: HarvestSummaryDto;
    /** Shows a "How this is estimated" row that opens the explanation. */
    onHowEstimated?: () => void;
}

/**
 * The "Harvest" block on a farm's details: the latest recorded harvest and the
 * estimated next one. Shared by the roaster's and the owner's Farm details so
 * both read the same numbers the same way. The estimate itself is worked out
 * on the server (backend/app/services/harvest_estimate_service.py).
 */
export default function HarvestEstimateGroup({ summary, onHowEstimated }: HarvestEstimateGroupProps) {
    const estimate = summary.estimate

    return (
        <InfoGroup title="Harvest">
            <InfoRow
                label="Latest recorded harvest"
                value={summary.latest_harvest
                    ? `${formatHarvestDate(summary.latest_harvest.harvest_date)} · ${summary.latest_harvest.quantity_kg} kg`
                    : 'No harvests recorded yet'}
            />
            {estimate.status === 'estimated' ? (
                <>
                    <InfoRow
                        label="Estimated next harvest (fresh cherry)"
                        value={`${estimate.low_kg}–${estimate.high_kg} kg`}
                    />
                    <InfoRow
                        label="Expected period (estimate)"
                        value={formatExpectedPeriod(estimate.expected_start, estimate.expected_end)}
                    />
                </>
            ) : (
                <InfoRow
                    label="Estimated next harvest"
                    value={`Not enough data yet: needs recorded harvests from ${estimate.seasons_needed} seasons`}
                />
            )}
            {onHowEstimated && (
                <Pressable
                    onPress={onHowEstimated}
                    accessibilityRole="button"
                    accessibilityLabel="How this is estimated"
                    style={styles.link}
                >
                    <Text style={styles.linkLabel}>How this is estimated</Text>
                    <MaterialDesignIcons name={'chevron-right' as never} size={22} color="#8A8578" />
                </Pressable>
            )}
        </InfoGroup>
    )
}

const styles = StyleSheet.create({
    link: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    linkLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: '#2E2B26',
    },
})
