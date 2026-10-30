import { ReactNode } from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { roasterStyles } from '../../styles/roaster/roasterStyles';

interface SectionCardProps {
    /** The small label above the card, such as "Harvest estimate". */
    label?: string;
    /** Pads the card and spaces its children; off for a card of fact rows. */
    padded?: boolean;
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
}

/** A labelled white card: the building block of every roaster details screen. */
export default function SectionCard({ label, padded = false, style, children }: SectionCardProps) {
    return (
        <View style={roasterStyles.section}>
            {label && <Text style={roasterStyles.sectionLabel}>{label}</Text>}
            <View style={[padded ? roasterStyles.cardPadded : roasterStyles.card, style]}>{children}</View>
        </View>
    )
}
