import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { actionButtonStyles } from '../../styles/common/actionButtonStyle';

export type ActionTone = 'primary' | 'accent' | 'outline' | 'quiet' | 'harvest' | 'danger'
    | 'brand' | 'tonal' | 'brandOutline' | 'dangerOutline';

interface ActionButtonProps {
    label: string;
    onPress: () => void;
    /** Material Design Icons glyph shown before the label. */
    icon?: string;
    /**
     * primary is the brown confirm button, accent the green one the redesign
     * uses for View Map and Add Farm, outline the bordered one it uses for
     * secondary actions, quiet the tinted one that partners a primary action,
     * danger the red destructive one. brand, tonal and brandOutline are the
     * roaster redesign's filled, tinted and outlined pills.
     */
    tone?: ActionTone;
    /**
     * bar is the full-width button that closes a form; tile is the square
     * quick-action card on the dashboard, with the glyph above the label.
     */
    layout?: 'bar' | 'tile';
    /**
     * rounded is the softened rectangle used by forms and footers; pill is the
     * fully rounded shape the farm cards use for View Map and Edit.
     */
    shape?: 'rounded' | 'pill';
    loading?: boolean;
    disabled?: boolean;
    /** Overrides the 46dp bar height, for the redesign's 40, 48 and 56dp pills. */
    height?: number;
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
    shape = 'rounded',
    loading = false,
    disabled = false,
    height,
}: ActionButtonProps) {
    const inactive = disabled || loading
    const isTile = layout === 'tile'
    // These sit on light ground, so their glyph and label take the dark label
    // colour rather than the white one
    // Tiles are filled now, so only the genuinely pale tones take dark ink
    const onLightGround = tone === 'outline' || tone === 'quiet'
    const redesign = tone === 'brand' || tone === 'tonal' || tone === 'brandOutline' || tone === 'dangerOutline'
    const redesignLabel = tone === 'tonal'
        ? actionButtonStyles.tonalLabel
        : tone === 'brandOutline' ? actionButtonStyles.brandOutlineLabel
            : tone === 'dangerOutline' ? actionButtonStyles.dangerOutlineLabel : actionButtonStyles.brandLabel
    const contentColor = redesign
        ? redesignLabel.color
        : onLightGround
            ? actionButtonStyles.quietLabel.color
            : actionButtonStyles.label.color

    return (
        <Pressable
            onPress={onPress}
            disabled={inactive}
            accessibilityRole="button"
            accessibilityLabel={label}
            // TalkBack says "disabled" / "busy" instead of only showing it (QA C-list)
            accessibilityState={{ disabled: inactive, busy: loading }}
            style={({ pressed }) => [
                actionButtonStyles.button,
                isTile && actionButtonStyles.tile,
                shape === 'pill' && actionButtonStyles.pill,
                tone === 'accent' && actionButtonStyles.accent,
                tone === 'outline' && actionButtonStyles.outline,
                tone === 'quiet' && actionButtonStyles.quiet,
                tone === 'harvest' && actionButtonStyles.harvest,
                tone === 'danger' && actionButtonStyles.danger,
                tone === 'brand' && actionButtonStyles.brand,
                tone === 'tonal' && actionButtonStyles.tonal,
                tone === 'brandOutline' && actionButtonStyles.brandOutline,
                // Discard on a draft: red, but not a filled alarm
                tone === 'dangerOutline' && actionButtonStyles.dangerOutline,
                // minHeight, not height: a large font size grows the button instead of clipping its label
                height !== undefined && (shape === 'pill' ? { minHeight: height, borderRadius: height / 2 } : { minHeight: height }),
                inactive && actionButtonStyles.inactive,
                pressed && actionButtonStyles.pressed,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={contentColor} />
            ) : (
                <View style={[actionButtonStyles.content, isTile && actionButtonStyles.contentTile]}>
                    {icon && (isTile ? (
                        <View style={actionButtonStyles.tileGlyphChip}>
                            <MaterialDesignIcons
                                name={icon as never}
                                size={24}
                                color={actionButtonStyles.tileGlyph.color}
                            />
                        </View>
                    ) : (
                        <MaterialDesignIcons
                            name={icon as never}
                            size={18}
                            color={contentColor}
                        />
                    ))}
                    <Text
                        style={
                            isTile
                                ? actionButtonStyles.tileLabel
                                : redesign
                                    ? redesignLabel
                                    : onLightGround
                                        ? actionButtonStyles.quietLabel
                                        : actionButtonStyles.label
                        }
                    >
                        {label}
                    </Text>
                </View>
            )}
        </Pressable>
    )
}
