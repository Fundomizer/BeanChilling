import { ReactElement } from 'react';
import { Text, View } from 'react-native';
import { detailCardStyles } from '../../styles/common/detailCardStyle';

export type DetailField = {
    label: string
    /** Blank values still render their label, keeping the rows aligned. */
    value: string
}

interface DetailCardProps {
    fields: DetailField[];
    /** Control on the right, e.g. the edit pencil on a harvesting record. */
    trailing?: ReactElement;
}

/**
 * A card listing label and value pairs.
 *
 * The harvesting records use it; any read-only summary of a record can too,
 * since the field list is a prop.
 */
export default function DetailCard({ fields, trailing }: DetailCardProps) {
    return (
        <View style={detailCardStyles.card}>
            <View style={detailCardStyles.fields}>
                {fields.map((field) => (
                    <View key={field.label} style={detailCardStyles.row}>
                        <Text style={detailCardStyles.label}>{field.label}</Text>
                        <Text style={detailCardStyles.value} numberOfLines={1}>
                            {field.value}
                        </Text>
                    </View>
                ))}
            </View>

            {trailing}
        </View>
    )
}
