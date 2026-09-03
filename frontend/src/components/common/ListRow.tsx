import { Image, ImageSourcePropType, Pressable, Text, View } from 'react-native'
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons'
import { COLORS } from '../../styles/theme'
import { listRowStyles } from '../../styles/common/listRowStyle'

type ListRowProps = {
    title: string
    /** Supporting copy under the title. Wraps to two lines. */
    body?: string
    /** Trailing detail such as a timestamp. */
    meta?: string
    /** Material Design Icons glyph name. */
    icon?: string
    /** Bundled image, used when a glyph will not do. Takes precedence over icon. */
    image?: ImageSourcePropType
    /** When set, the icon sits inside a filled circle of this colour. */
    badgeColor?: string
    /** Shows the unread marker on the right. */
    unread?: boolean
    onPress?: () => void
}

/**
 * A row in a banded list.
 *
 * Shared by Notifications (with a coloured badge) and Activity Logs and
 * Messages (without one) - the designs use the same skeleton for all three,
 * differing only in whether the icon is circled.
 */
export default function ListRow({
    title,
    body,
    meta,
    icon,
    image,
    badgeColor,
    unread = false,
    onPress,
}: ListRowProps) {
    const hasLeading = Boolean(image || icon)

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            style={listRowStyles.row}
            accessibilityRole={onPress ? 'button' : undefined}
        >
            {hasLeading && (
                <View style={[listRowStyles.leading, badgeColor ? { backgroundColor: badgeColor } : null]}>
                    {image ? (
                        <Image source={image} style={listRowStyles.image} resizeMode="contain" />
                    ) : (
                        <MaterialDesignIcons
                            name={icon as never}
                            size={30}
                            color={badgeColor ? COLORS.brandText : COLORS.drawerItem}
                        />
                    )}
                </View>
            )}

            <View style={listRowStyles.content}>
                <Text style={listRowStyles.title}>{title}</Text>
                {body ? (
                    <Text style={listRowStyles.body} numberOfLines={2}>
                        {body}
                    </Text>
                ) : null}
                {meta ? <Text style={listRowStyles.meta}>{meta}</Text> : null}
            </View>

            {unread && <View style={listRowStyles.unreadDot} />}
        </Pressable>
    )
}
