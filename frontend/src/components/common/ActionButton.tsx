import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { actionButtonStyles } from '../../styles/common/actionButtonStyle';

type ActionTone = 'primary' | 'danger';

interface ActionButtonProps {
    label: string;
    onPress: () => void;
    /** Material Design Icons glyph shown before the label. */
    icon?: string;
    /** Primary is the brown confirm button; danger is the red destructive one. */
    tone?: ActionTone;
    loading?: boolean;
    disabled?: boolean;
}

/**
 * The full-width button that closes every form.
 *
 * Add Farm, Add Record and Save changes are the same brown pill, and Delete
 * Farm is the same shape in red, so the tone is a prop rather than a component.
 */
export default function ActionButton({
    label,
    onPress,
    icon,
    tone = 'primary',
    loading = false,
    disabled = false,
}: ActionButtonProps) {
    const inactive = disabled || loading

    return (
        <Pressable
            onPress={onPress}
            disabled={inactive}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => [
                actionButtonStyles.button,
                tone === 'danger' && actionButtonStyles.danger,
                inactive && actionButtonStyles.inactive,
                pressed && actionButtonStyles.pressed,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={actionButtonStyles.label.color} />
            ) : (
                <View style={actionButtonStyles.content}>
                    {icon && (
                        <MaterialDesignIcons
                            name={icon as never}
                            size={18}
                            color={actionButtonStyles.label.color}
                        />
                    )}
                    <Text style={actionButtonStyles.label}>{label}</Text>
                </View>
            )}
        </Pressable>
    )
}
