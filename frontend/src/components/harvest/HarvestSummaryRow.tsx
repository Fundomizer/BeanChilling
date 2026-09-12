import { Text, View } from 'react-native';
import { HarvestSummary } from '../../types/HarvestTypes';
import { harvestSummaryStyles } from '../../styles/harvest/harvestSummaryStyle';

interface HarvestSummaryRowProps {
    item: HarvestSummary;
}

/**
 * One harvest period: the dates and the total on the first line, then the grade
 * as a chip beside the picking method.
 */
export default function HarvestSummaryRow({ item }: HarvestSummaryRowProps) {
    return (
        <View style={harvestSummaryStyles.row}>
            <View style={harvestSummaryStyles.topLine}>
                <Text style={harvestSummaryStyles.period}>{item.period}</Text>
                <Text style={harvestSummaryStyles.total}>{item.total}</Text>
            </View>

            <View style={harvestSummaryStyles.detailLine}>
                {item.grade ? (
                    <View style={harvestSummaryStyles.chip}>
                        <Text style={harvestSummaryStyles.chipLabel}>{item.grade}</Text>
                    </View>
                ) : null}
                {item.method ? (
                    <Text style={harvestSummaryStyles.method}>{item.method}</Text>
                ) : null}
            </View>
        </View>
    )
}
