import { ReactNode } from 'react';
import { StyleProp, Text, TextStyle, View } from 'react-native';
import { roasterStyles } from '../../styles/roaster/roasterStyles';

interface FactRowProps {
    label: string;
    value: string;
    /** Draws the rule above the row; off for the first row of a card. */
    rule?: boolean;
    /** Makes the value a link (an email or phone number). */
    onValuePress?: () => void;
    valueStyle?: StyleProp<TextStyle>;
    /** A 40dp control after the value, such as a copy button. */
    trailing?: ReactNode;
}

/** "Label | value" inside a roaster card, the value set to the right. */
export default function FactRow({ label, value, rule = true, onValuePress, valueStyle, trailing }: FactRowProps) {
    return (
        <View style={[roasterStyles.factRow, rule && roasterStyles.factRowRule]}>
            <Text style={roasterStyles.factLabel}>{label}</Text>
            <Text
                style={[roasterStyles.factValue, onValuePress && roasterStyles.factLink, valueStyle]}
                onPress={onValuePress}
                accessibilityRole={onValuePress ? 'link' : undefined}
            >
                {value}
            </Text>
            {trailing}
        </View>
    )
}
