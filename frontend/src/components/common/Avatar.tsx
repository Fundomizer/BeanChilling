import { Image, Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS } from '../../styles/theme';
import { avatarStyles } from '../../styles/common/avatarStyle';

interface AvatarProps {
    /** Remote photo. Falls back to a generic glyph when absent. */
    uri?: string;
    size?: number;
    /**
     * Shown when there is no photo, e.g. "M". Falls back to a generic glyph
     * when this is absent too.
     */
    initials?: string;
    /** Fill behind the initials. */
    tone?: string;
    /** Shows the pencil badge the profile screen uses. */
    editable?: boolean;
    onEdit?: () => void;
}

/**
 * The signed-in person's picture.
 *
 * Shared by the navigation drawer and the profile screen, which show the same
 * thing at different sizes - the profile one adds an edit badge.
 */
export default function Avatar({
    uri,
    size = 56,
    initials,
    tone,
    editable = false,
    onEdit,
}: AvatarProps) {
    const box = { width: size, height: size, borderRadius: size / 2 };

    return (
        <View style={[avatarStyles.container, box, tone ? { backgroundColor: tone } : null]}>
            {uri ? (
                <Image source={{ uri }} style={[avatarStyles.image, box]} />
            ) : initials ? (
                <Text style={[avatarStyles.initials, { fontSize: size * 0.4 }]}>{initials}</Text>
            ) : (
                <MaterialDesignIcons
                    name={'account-circle' as never}
                    size={size}
                    color={COLORS.brandText}
                />
            )}

            {editable && (
                <Pressable
                    onPress={onEdit}
                    hitSlop={8}
                    style={avatarStyles.editBadge}
                    accessibilityRole="button"
                    accessibilityLabel="Change profile photo"
                >
                    <MaterialDesignIcons name={'pencil' as never} size={12} color={COLORS.brandText} />
                </Pressable>
            )}
        </View>
    );
}
