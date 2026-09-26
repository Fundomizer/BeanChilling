import { ReactElement } from 'react';
import { Image, ImageSourcePropType, Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS } from '../../styles/theme';
import { listRowStyles } from '../../styles/common/listRowStyle';

interface ListRowProps {
    title: string;
    /** Supporting copy under the title. Wraps to two lines. */
    body?: string;
    /** Trailing detail such as a timestamp. */
    meta?: string;
    /** Material Design Icons glyph name. */
    icon?: string;
    /** Bundled image, used when a glyph will not do. Takes precedence over icon. */
    image?: ImageSourcePropType;
    /** When set, the icon sits inside a filled circle of this colour. */
    badgeColor?: string;
    /** Tints the glyph itself, as the profile menu does in green. */
    iconColor?: string;
    /**
     * Circle suits a glyph badge, square a photo thumbnail as the farm list
     * uses, and dot the small status marker on the dashboard's activity rows.
     */
    leadingShape?: 'circle' | 'square' | 'dot';
    /** Shows the unread marker on the right. */
    unread?: boolean;
    /**
     * Trailing affordance. The profile menu uses a chevron; pass an element to
     * put a control there instead, as the farm list does with its edit button.
     */
    trailing?: 'chevron' | 'none' | ReactElement;
    /**
     * banded sits on the tinted list background used by notifications and
     * activity logs; plain sits on a white card, as the profile menu does; card
     * is the inset rounded row the farm list uses; compact is the short,
     * borderless row the dashboard stacks inside one card.
     */
    variant?: 'banded' | 'plain' | 'card' | 'compact';
    onPress?: () => void;
}

/**
 * A row in a banded list.
 *
 * Shared by Notifications (with a coloured badge), Activity Logs, the profile
 * menu (without one) and My Farm (a square photo and an edit button) - the
 * designs use the same skeleton, differing only in the leading and trailing
 * slots.
 */
export default function ListRow({
    title,
    body,
    meta,
    icon,
    image,
    badgeColor,
    iconColor,
    leadingShape = 'circle',
    unread = false,
    trailing = 'none',
    variant = 'banded',
    onPress,
}: ListRowProps) {
    // A dot carries no glyph or image, so it needs its own reason to render
    const hasLeading = Boolean(image || icon || leadingShape === 'dot')

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            style={[
                listRowStyles.row,
                variant === 'plain' && listRowStyles.rowPlain,
                variant === 'card' && listRowStyles.rowCard,
                variant === 'compact' && listRowStyles.rowCompact,
            ]}
            accessibilityRole={onPress ? 'button' : undefined}
        >
            {hasLeading && (
                <View
                    style={[
                        listRowStyles.leading,
                        leadingShape === 'square' && listRowStyles.leadingSquare,
                        leadingShape === 'dot' && listRowStyles.leadingDot,
                        variant === 'plain' && listRowStyles.leadingPlain,
                        badgeColor ? { backgroundColor: badgeColor } : null,
                    ]}
                >
                    {leadingShape === 'dot' ? null : image ? (
                        <Image
                            source={image}
                            style={
                                leadingShape === 'square' ? listRowStyles.thumbnail : listRowStyles.image
                            }
                            resizeMode={leadingShape === 'square' ? 'cover' : 'contain'}
                        />
                    ) : (
                        <MaterialDesignIcons
                            name={icon as never}
                            size={variant === 'plain' ? 24 : 30}
                            color={iconColor ?? (badgeColor ? COLORS.brandText : COLORS.drawerItem)}
                        />
                    )}
                </View>
            )}

            <View style={listRowStyles.content}>
                <Text style={[listRowStyles.title, variant === 'compact' && listRowStyles.titleCompact]}>
                    {title}
                </Text>
                {body ? (
                    <Text
                        style={[
                            listRowStyles.body,
                            variant === 'plain' && listRowStyles.bodyPlain,
                            variant === 'compact' && listRowStyles.bodyCompact,
                        ]}
                        numberOfLines={variant === 'compact' ? 1 : 2}
                    >
                        {body}
                    </Text>
                ) : null}
                {meta ? <Text style={listRowStyles.meta}>{meta}</Text> : null}
            </View>

            {unread && <View style={listRowStyles.unreadDot} />}

            {trailing === 'chevron' ? (
                <MaterialDesignIcons name={'chevron-right' as never} size={22} color={COLORS.chevron} />
            ) : (
                trailing !== 'none' && trailing
            )}
        </Pressable>
    )
}
