import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import AppDropdown from '../wrappers/AppDropdown';
import { FarmFilters } from '../../utils/farmFilters';
import { farmFilterBarStyles as styles } from '../../styles/roaster/farmFilterBarStyle';
import { COLORS } from '../../styles/theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTH_OPTIONS = [
    { label: 'Any harvest month', value: 0 },
    ...MONTHS.map((month, index) => ({ label: `Harvest in ${month}`, value: index + 1 })),
]

// Long enough not to filter on every keystroke, short enough to feel instant
const SEARCH_DELAY_MS = 250

interface FarmFilterBarProps {
    filters: FarmFilters
    onChange: (filters: FarmFilters) => void
    month: number | null
    onMonthChange: (month: number | null) => void
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            hitSlop={4}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.chipPressed]}
        >
            {selected && <MaterialDesignIcons name="check" size={18} color={COLORS.rdOnPrimaryContainer} />}
            <Text style={styles.chipLabel}>{label}</Text>
        </Pressable>
    )
}

/**
 * Search and filters for Coffee farms: a search field, chips for variety and
 * "For sale", and the expected harvest month.
 */
export default function FarmFilterBar({ filters, onChange, month, onMonthChange }: FarmFilterBarProps) {
    // The field shows every keystroke; the list follows after a short pause
    const [typed, setTyped] = useState(filters.query)
    useEffect(() => {
        if (typed === filters.query) return
        const timer = setTimeout(() => onChange({ ...filters, query: typed }), SEARCH_DELAY_MS)
        return () => clearTimeout(timer)
    }, [typed, filters, onChange])

    return (
        <View style={styles.bar}>
            <View style={styles.search}>
                <MaterialDesignIcons name="magnify" size={24} color={COLORS.rdTextSecondary} />
                <TextInput
                    value={typed}
                    onChangeText={setTyped}
                    placeholder="Search farm, town or variety"
                    placeholderTextColor={COLORS.rdTextSecondary}
                    style={styles.searchInput}
                    returnKeyType="search"
                    accessibilityLabel="Search farms"
                />
                {typed ? (
                    <Pressable
                        onPress={() => {
                            setTyped('')
                            onChange({ ...filters, query: '' })
                        }}
                        hitSlop={12}
                        accessibilityRole="button"
                        accessibilityLabel="Clear search"
                    >
                        <MaterialDesignIcons name="close" size={20} color={COLORS.rdTextSecondary} />
                    </Pressable>
                ) : null}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                <Chip
                    label="Arabica"
                    selected={filters.variety === 'arabica'}
                    onPress={() => onChange({ ...filters, variety: filters.variety === 'arabica' ? null : 'arabica' })}
                />
                <Chip
                    label="Robusta"
                    selected={filters.variety === 'robusta'}
                    onPress={() => onChange({ ...filters, variety: filters.variety === 'robusta' ? null : 'robusta' })}
                />
                <Chip
                    label="For sale"
                    selected={filters.forSale}
                    onPress={() => onChange({ ...filters, forSale: !filters.forSale })}
                />
            </ScrollView>

            <AppDropdown
                data={MONTH_OPTIONS}
                labelField="label"
                valueField="value"
                value={month ?? 0}
                placeholder="Any harvest month"
                onChange={(choice) => onMonthChange(choice.value ? Number(choice.value) : null)}
            />
        </View>
    )
}
