import { Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { optionPillsStyles } from '../../styles/common/optionPillsStyle';
import { COLORS } from '../../styles/theme';

export type PillOption<T> = {
    value: T;
    label: string;
}

interface OptionPillsProps<T> {
    options: readonly PillOption<T>[];
    /** One value, or a list when several can be picked (each tap toggles). */
    selected: T | readonly T[];
    onSelect: (value: T) => void;
}

/**
 * Picks one value from a short list of chips (Figma's variety chips): the
 * chosen one tinted with a tick, the others outlined.
 *
 * A dropdown hides the options behind a tap; with two to four of them the
 * whole choice fits on one row.
 */
export default function OptionPills<T extends string>({
    options,
    selected,
    onSelect,
}: OptionPillsProps<T>) {
    return (
        <View style={optionPillsStyles.row}>
            {options.map((option) => {
                const isSelected = Array.isArray(selected) ? selected.includes(option.value) : option.value === selected

                return (
                    <Pressable
                        key={option.value}
                        onPress={() => onSelect(option.value)}
                        style={[optionPillsStyles.pill, isSelected ? optionPillsStyles.pillSelected : optionPillsStyles.pillUnselected]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        // 40dp tall as designed; the slop makes the touch target 48dp
                        hitSlop={4}
                    >
                        {isSelected && <MaterialDesignIcons name="check" size={20} color={COLORS.rdOnPrimaryContainer} />}
                        <Text style={optionPillsStyles.label}>{option.label}</Text>
                    </Pressable>
                )
            })}
        </View>
    );
}
