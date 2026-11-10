import { ReactNode, useCallback } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import ScreenHeader from '../../components/common/ScreenHeader';
import SectionCard from '../../components/roaster/SectionCard';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { useGuestFarm } from '../../hooks/useFarm';
import { useResource } from '../../hooks/useResource';
import { HarvestSummaryDto, formatExpectedPeriod, getHarvestSummary } from '../../services/harvest/getHarvestSummary';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { RootStackParams } from '../../types/navigationTypes';
import { formatSeasonSpan } from '../../utils/formatHarvestDate';
import { estimateProgress, estimateTallyLabel, estimateWaitingTitle } from '../../utils/estimateProgress';

/**
 * Plain-language version of the estimate method (Figma "How this is
 * estimated"). Keep it in step with backend/app/services/harvest_estimate_service.py:
 * SEASON_GAP_DAYS, MIN_SEASONS, MAX_SEASONS, ROUND_TO_KG and CHERRY_TO_GREEN_RATIO.
 */
const STEPS = [
    '1. Harvests less than 90 days apart count as one season.',
    "2. Each finished season's kg are added up. A season still running is left out.",
    '3. Estimated yield = lowest to highest total of the last 3 finished seasons, rounded to 10 kg.',
    "4. Expected period = the last season's months, one year later.",
    '5. Green coffee ≈ fresh cherry ÷ 5.5, the usual weight lost in processing (farms range about 5 to 6). '
        + 'An approximation for planning, not a weighed figure.',
]

/** "420 kg" or "180 + 320 = 500 kg" */
function kgWorking(records: { kg: number }[], total: number): string {
    const kg = (value: number) => `${Math.round(value)}`
    return records.length > 1
        ? `${records.map((record) => kg(record.kg)).join(' + ')} = ${kg(total)} kg`
        : `${kg(total)} kg`
}

/** The heading and lines of the "This farm" card, worked from its summary. */
function thisFarm(summary: HarvestSummaryDto): { heading: string; lines: string[] } {
    const seasons = summary.seasons ?? []
    const lines = seasons.map((season) =>
        `${season.start.slice(0, 4)} season: ${formatSeasonSpan(season.start, season.end)} · ${kgWorking(season.records, season.total_kg)}`)
    const estimate = summary.estimate

    if (estimate.status !== 'estimated') {
        const progress = estimateProgress(estimate)!
        return {
            heading: estimateWaitingTitle(progress),
            lines: [
                ...lines,
                lines.length === 0
                    ? `No finished seasons logged yet, ${estimateTallyLabel(progress)}.`
                    : `${estimateTallyLabel(progress)}, ${progress.missing} more to go.`,
            ],
        }
    }

    const range = `${estimate.low_kg}–${estimate.high_kg} kg`
    const last = seasons[seasons.length - 1]
    if (last) {
        const span = formatSeasonSpan(last.start, last.end)
        lines.push(`Range ${range}. Period ${span} shifted to ${estimate.expected_end.slice(0, 4)}.`)
    }
    return { heading: `${range} · ${formatExpectedPeriod(estimate.expected_start, estimate.expected_end)}`, lines }
}

function Explainer({ label, heading, children }: { label: string; heading: string; children: ReactNode }) {
    return (
        <SectionCard label={label} padded>
            <Text style={roasterStyles.titleSmall}>{heading}</Text>
            <View>{children}</View>
        </SectionCard>
    )
}

export default function HowEstimatedScreen() {
    const navigation = useNavigation()
    const farmId = useRoute<RouteProp<RootStackParams, 'HowEstimated'>>().params?.farmId ?? ''
    const bottomSpace = useBottomSafeSpace()

    const { data: farm } = useGuestFarm(farmId)
    const fetchSummary = useCallback(
        (signal?: AbortSignal) => farmId ? getHarvestSummary(farmId, signal) : Promise.resolve(null),
        [farmId],
    )
    const { data: summary } = useResource(fetchSummary, "Couldn't load harvests")
    const farmCard = summary ? thisFarm(summary) : null

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="How this is estimated" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />
            <ScrollView contentContainerStyle={[roasterStyles.body, { paddingBottom: 16 + bottomSpace }]}>
                <Explainer label="What it uses" heading="Only harvests logged by the farm owner">
                    <Text style={roasterStyles.bodySecondary}>
                        Each record's harvest date and kg of fresh cherry, from Log harvest. Nothing else is typed in for the estimate.
                    </Text>
                </Explainer>

                <Explainer label="How it is worked out" heading="Five fixed steps, the same for every farm">
                    {STEPS.map((step) => (
                        <Text key={step} style={roasterStyles.bodySecondary}>{step}</Text>
                    ))}
                </Explainer>

                {farmCard && (
                    <Explainer label={farm?.code ? `This farm · ${farm.code}` : 'This farm'} heading={farmCard.heading}>
                        {farmCard.lines.map((line) => (
                            <Text key={line} style={roasterStyles.bodySecondary}>{line}</Text>
                        ))}
                    </Explainer>
                )}

                <Explainer label="Not counted" heading="Weather, tree age, trees added or removed">
                    <Text style={roasterStyles.bodySecondary}>
                        Harvests not logged in the app are not counted either. A farm needs at least 2 finished seasons;
                        until then the farm shows how many seasons are still to go.
                    </Text>
                </Explainer>
            </ScrollView>
        </View>
    )
}
