import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import FormField from '../common/FormField';
import OptionPills from '../common/OptionPills';
import AppTextInput from '../wrappers/AppTextInput';
import { TreeTraits } from '../../types/GISTypes';
import { treeTraitsStyles as styles } from '../../styles/farm/treeTraitsStyle';
import { COLORS } from '../../styles/theme';

type NumberTrait = 'heightCm' | 'canopyCm' | 'firstFloweringMonths' | 'firstFruitingMonths' | 'yieldPerTreeKg'

const NUMBER_FIELDS: { key: NumberTrait; label: string; unit: string; decimal?: boolean }[] = [
    { key: 'heightCm', label: 'Height', unit: 'cm' },
    { key: 'canopyCm', label: 'Canopy width', unit: 'cm' },
    { key: 'firstFloweringMonths', label: 'Age at first flowering', unit: 'months' },
    { key: 'firstFruitingMonths', label: 'Age at first fruiting', unit: 'months' },
    { key: 'yieldPerTreeKg', label: 'Yield per tree', unit: 'kg', decimal: true },
]

const VIGOR = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
] as const

/** The typed text as a number; blank or unreadable means "not recorded". */
export function parseTrait(text: string, decimal = false): number | null {
    const cleaned = text.replace(',', '.').trim()
    if (!cleaned) return null
    const value = Number(cleaned)
    if (!Number.isFinite(value) || value < 0) return null
    return decimal ? value : Math.round(value)
}

function asText(value: number | null | undefined): string {
    return value === null || value === undefined ? '' : String(value)
}

interface TreeTraitsFieldsProps {
    traits: TreeTraits
    onChange: <K extends keyof TreeTraits>(key: K, value: TreeTraits[K]) => void
}

/**
 * "More tree details": the optional measurements for profiling a tree (the
 * adviser's list). Collapsed until opened, so adding or editing a tree stays
 * quick for an owner who doesn't record them; it opens by itself when the
 * tree already has some.
 */
export default function TreeTraitsFields({ traits, onChange }: TreeTraitsFieldsProps) {
    const recorded = NUMBER_FIELDS.some(({ key }) => traits[key] != null) || Boolean(traits.vigor || traits.notes)
    const [open, setOpen] = useState(recorded)
    // Kept as typed, so "2." or "2,5" survive while a decimal is half-entered
    const [typed, setTyped] = useState<Record<NumberTrait, string>>(() => ({
        heightCm: asText(traits.heightCm),
        canopyCm: asText(traits.canopyCm),
        firstFloweringMonths: asText(traits.firstFloweringMonths),
        firstFruitingMonths: asText(traits.firstFruitingMonths),
        yieldPerTreeKg: asText(traits.yieldPerTreeKg),
    }))

    return (
        <View>
            <Pressable
                onPress={() => setOpen((value) => !value)}
                style={styles.toggle}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
            >
                <View style={styles.toggleText}>
                    <Text style={styles.toggleLabel}>More tree details</Text>
                    <Text style={styles.toggleHint}>Optional: height, canopy, vigor, flowering, yield, notes</Text>
                </View>
                <MaterialDesignIcons name={open ? 'chevron-up' : 'chevron-down'} size={24} color={COLORS.rdTextSecondary} />
            </Pressable>

            {open && (
                <View style={styles.fields}>
                    {NUMBER_FIELDS.map(({ key, label, unit, decimal }) => (
                        <FormField key={key} label={`${label} (${unit})`}>
                            <AppTextInput
                                value={typed[key]}
                                onChangeText={(text) => {
                                    setTyped((current) => ({ ...current, [key]: text }))
                                    onChange(key, parseTrait(text, decimal))
                                }}
                                placeholder="Not recorded"
                                keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
                                mode="flat"
                            />
                        </FormField>
                    ))}

                    <FormField label="Vigor" hint="How strongly the tree is growing. Tap again to clear.">
                        <OptionPills
                            options={VIGOR}
                            selected={traits.vigor ?? []}
                            onSelect={(value) => onChange('vigor', traits.vigor === value ? null : value)}
                        />
                    </FormField>

                    <FormField label="Notes">
                        <AppTextInput
                            value={traits.notes ?? ''}
                            onChangeText={(text) => onChange('notes', text || null)}
                            placeholder="Anything else worth recording"
                            mode="flat"
                            multiline
                            maxLength={1000}
                        />
                    </FormField>
                </View>
            )}
        </View>
    )
}
