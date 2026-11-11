import { Pressable } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS } from '../../styles/theme';

interface IconButtonProps {
    /** Material Design Icons glyph name. */
    name: string;
    /** Spoken by screen readers, so say what it does, not what it looks like. */
    label: string;
    onPress: () => void;
    size?: number;
    color?: string;
}

/**
 * A bare glyph that behaves like a button.
 *
 * The headers and rows are full of these - the settings cog, My Farm's add and
 * edit controls - and they all want the same hit area and colour.
 */
export default function IconButton({
    name,
    label,
    onPress,
    size = 24,
    color = COLORS.brandText,
}: IconButtonProps) {
    return (
        <Pressable onPress={onPress} hitSlop={14} accessibilityRole="button" accessibilityLabel={label}>
            <MaterialDesignIcons name={name as never} size={size} color={color} />
        </Pressable>
    )
}
