import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { actionButtonStyles } from '../../styles/common/actionButtonStyle';

type ActionTone = 'primary' | 'accent' | 'danger';

interface ActionButtonProps {
    label: string;
    onPress: () => void;
    /** Material Design Icons glyph shown before the label. */
    icon?: string;
    /**
     * primary is the brown confirm button, accent the green one the redesign
     * uses for View Map and Add Farm, danger the red destructive one.
     */
    tone?: ActionTone;
    /**
     * bar is the full-width button that closes a form; tile is the square
     * quick-action card on the dashboard, with the glyph above the label.
     */
    layout?: 'bar' | 'tile';
    loading?: boolean;
    disabled?: boolean;
}

/**
 * The full-width button that closes every form.
 *
 * Add Farm, Add Record and Save changes are the same brown pill, and Delete
 * Farm is the same shape in red, so the tone is a prop rather than a component.
 * The dashboard's quick actions are the same press target in a card, which is
 * what `layout` switches.
 */
export default function ActionButton({
    label,
    onPress,
    icon,
    tone = 'primary',
    layout = 'bar',
    loading = false,
    disabled = false,
}: ActionButtonProps) {
    const inactive = disabled || loading
    const isTile = layout === 'tile'
    // The tile sits on a light card, so its glyph and label invert
    const contentColor = isTile
        ? actionButtonStyles.tileLabel.color
        : actionButtonStyles.label.color

    return (
        <Pressable
            onPress={onPress}
            disabled={inactive}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => [
                actionButtonStyles.button,
                isTile && actionButtonStyles.tile,
                tone === 'accent' && actionButtonStyles.accent,
                tone === 'danger' && actionButtonStyles.danger,
                inactive && actionButtonStyles.inactive,
                pressed && actionButtonStyles.pressed,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={contentColor} />
            ) : (
                <View style={[actionButtonStyles.content, isTile && actionButtonStyles.contentTile]}>
                    {icon && (
                        <MaterialDesignIcons
                            name={icon as never}
                            size={isTile ? 26 : 18}
                            color={isTile ? actionButtonStyles.tileGlyph.color : contentColor}
                        />
                    )}
                    <Text style={isTile ? actionButtonStyles.tileLabel : actionButtonStyles.label}>
                        {label}
                    </Text>
                </View>
            )}
        </Pressable>
    )
}
