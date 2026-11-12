import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { CoffeeTree } from '../../types/GISTypes';
import { COLORS, TEXT_STYLES } from '../../styles/theme';

type Variety = CoffeeTree['coffeeType']

const OPTIONS: { value: Variety; label: string; color: string }[] = [
    { value: 'arabica', label: 'Arabica', color: COLORS.rdArabica },
    { value: 'robusta', label: 'Robusta', color: COLORS.rdRobusta },
]

/**
 * Variety as two big buttons (Figma redesign; users asked for no typing):
 * one tap, a colour dot that matches the map pins, and a tick on the chosen
 * one. Nothing chosen yet shows both unticked.
 */
export default function VarietyButtons({ value, onChange, invalid = false, disabled = false }: {
    value: Variety | null | undefined
    onChange: (value: Variety) => void
    invalid?: boolean
    disabled?: boolean
}) {
    return (
        <View style={[styles.row, invalid && styles.invalid]} accessibilityRole="radiogroup" accessibilityLabel="Variety">
            {OPTIONS.map((option, index) => {
                const selected = value === option.value
                return (
                    <Pressable
                        key={option.value}
                        onPress={() => onChange(option.value)}
                        disabled={disabled}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected, disabled }}
                        accessibilityLabel={option.label}
                        style={({ pressed }) => [
                            styles.button,
                            index > 0 && styles.divider,
                            selected && styles.selected,
                            pressed && styles.pressed,
                        ]}
                    >
                        {selected && <MaterialDesignIcons name="check" size={18} color={COLORS.rdPrimary} />}
                        <View style={[styles.dot, { backgroundColor: option.color }]} />
                        <Text style={[styles.label, selected && styles.labelSelected]}>{option.label}</Text>
                    </Pressable>
                )
            })}
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        minHeight: 56,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
        overflow: 'hidden',
        backgroundColor: COLORS.rdCard,
    },
    invalid: {
        borderWidth: 2,
        borderColor: COLORS.dangerInk,
    },
    button: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
    },
    divider: {
        borderLeftWidth: 1,
        borderLeftColor: COLORS.rdBorderSubtle,
    },
    selected: {
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    pressed: {
        opacity: 0.8,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    label: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdText,
    },
    labelSelected: {
        color: COLORS.rdOnPrimaryContainer,
    },
})
