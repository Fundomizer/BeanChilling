import { View } from 'react-native';
import AppCheckbox from '../wrappers/AppCheckbox';
import { LEAF_ATTRIBUTES, LeafAttribute } from '../../constants/leafAttributes';
import { leafAttributeChecklistStyles } from '../../styles/farm/leafAttributeChecklistStyle';

interface LeafAttributeChecklistProps {
    selected: LeafAttribute[];
    onChange: (selected: LeafAttribute[]) => void;
    disabled?: boolean;
}

/**
 * A checkbox per leaf attribute, for the add-tree sheet and the edit form.
 * The ticks are kept in LEAF_ATTRIBUTES order whatever order they are ticked in.
 */
export default function LeafAttributeChecklist({ selected, onChange, disabled }: LeafAttributeChecklistProps) {
    function toggle(value: LeafAttribute) {
        const ticked = selected.includes(value)
            ? selected.filter((item) => item !== value)
            : [...selected, value];
        onChange(LEAF_ATTRIBUTES.map((item) => item.value).filter((item) => ticked.includes(item)));
    }

    return (
        <View style={leafAttributeChecklistStyles.list}>
            {LEAF_ATTRIBUTES.map(({ value, label }) => (
                <AppCheckbox
                    key={value}
                    label={label}
                    status={selected.includes(value) ? 'checked' : 'unchecked'}
                    onPress={() => toggle(value)}
                    disabled={disabled}
                    position="leading"
                    style={leafAttributeChecklistStyles.item}
                    labelStyle={leafAttributeChecklistStyles.label}
                />
            ))}
        </View>
    );
}
