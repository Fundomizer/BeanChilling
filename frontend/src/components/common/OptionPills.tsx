import { Pressable, Text, View } from 'react-native';
import { optionPillsStyles } from '../../styles/common/optionPillsStyle';
import { COLORS } from '../../styles/theme';

export type PillOption<T> = {
    value: T;
    label: string;
    /** Fill for this pill when it is the selected one. */
    tint?: string;
}

interface OptionPillsProps<T> {
    options: PillOption<T>[];
    selected: T;
    onSelect: (value: T) => void;
}

/**
 * Picks one value from a short list of pills.
 *
 * A dropdown hides the options behind a tap; with two to four of them the
 * whole choice fits on one row, which is how the tree sheet already asks for
 * a coffee variety.
 */
export default function OptionPills<T extends string>({
    options,
    selected,
    onSelect,
}: OptionPillsProps<T>) {
    return (
        <View style={optionPillsStyles.row}>
            {options.map((option) => {
                const isSelected = option.value === selected

                return (
                    <Pressable
                        key={option.value}
                        onPress={() => onSelect(option.value)}
                        style={[
                            optionPillsStyles.pill,
                            isSelected
                                ? { backgroundColor: option.tint ?? COLORS.accentColor }
                                : optionPillsStyles.pillUnselected,
                        ]}
                    >
                        <Text
                            style={
                                isSelected
                                    ? optionPillsStyles.labelSelected
                                    : optionPillsStyles.labelUnselected
                            }
                        >
                            {option.label}
                        </Text>
                    </Pressable>
                )
            })}
        </View>
    );
}
