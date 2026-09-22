import { useState } from 'react';
import { KeyboardTypeOptions, Pressable, Text, TextInput, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import IconButton from './IconButton';
import { COLORS } from '../../styles/theme';
import { chipInputStyles } from '../../styles/common/chipInputStyle';

interface ChipInputProps {
    /** The entries already added, shown as removable chips. */
    values: string[];
    onAdd: (value: string) => void;
    onRemove: (value: string) => void;
    placeholder?: string;
    /** For entries that aren't prose, e.g. "email-address" (which also stops auto-capitalising). */
    keyboardType?: KeyboardTypeOptions;
}

/**
 * A bordered box holding removable chips and an entry field.
 *
 * The farm form uses it for the roasters' emails; anything that collects a short
 * list of entries can reuse it.
 */
export default function ChipInput({ values, onAdd, onRemove, placeholder, keyboardType }: ChipInputProps) {
    const [draft, setDraft] = useState('')

    function commit() {
        const entry = draft.trim()
        // Ignore blanks and repeats rather than letting them into the list
        if (!entry || values.includes(entry)) return
        onAdd(entry)
        setDraft('')
    }

    return (
        <View style={chipInputStyles.box}>
            <View style={chipInputStyles.entries}>
                {values.map((value) => (
                    <View key={value} style={chipInputStyles.chip}>
                        <Text style={chipInputStyles.chipLabel}>{value}</Text>
                        <Pressable
                            onPress={() => onRemove(value)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${value}`}
                        >
                            <MaterialDesignIcons
                                name={'close-circle' as never}
                                size={14}
                                color={COLORS.chipText}
                            />
                        </Pressable>
                    </View>
                ))}

                <TextInput
                    value={draft}
                    onChangeText={setDraft}
                    onSubmitEditing={commit}
                    placeholder={values.length === 0 ? placeholder : undefined}
                    placeholderTextColor={COLORS.inputPlaceholder}
                    style={chipInputStyles.input}
                    returnKeyType="done"
                    keyboardType={keyboardType}
                    autoCapitalize={keyboardType === 'email-address' ? 'none' : undefined}
                    autoCorrect={keyboardType === 'email-address' ? false : undefined}
                />
            </View>

            <IconButton name="plus" label="Add entry" onPress={commit} size={20} />
        </View>
    )
}
