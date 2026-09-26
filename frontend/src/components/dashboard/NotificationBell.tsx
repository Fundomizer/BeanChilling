import { Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS } from '../../styles/theme';
import { notificationBellStyles as styles } from '../../styles/dashboard/notificationBellStyle';

interface NotificationBellProps {
    /** How many notifications have not been opened yet. */
    unread: number
    onPress: () => void
}

/**
 * The bell at the top right of Home (thesis Figures 8 and 28). A count sits on
 * it while there is something new, so it reads at a glance without opening.
 */
export default function NotificationBell({ unread, onPress }: NotificationBellProps) {
    return (
        <Pressable
            onPress={onPress}
            hitSlop={12}
            style={styles.button}
            accessibilityRole="button"
            accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        >
            <MaterialDesignIcons
                name={(unread > 0 ? 'bell-ring-outline' : 'bell-outline') as never}
                size={26}
                color={COLORS.headerSurface}
            />
            {unread > 0 && (
                <View style={styles.badge}>
                    <Text style={styles.badgeLabel}>{unread > 9 ? '9+' : unread}</Text>
                </View>
            )}
        </Pressable>
    )
}
