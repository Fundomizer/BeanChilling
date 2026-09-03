import { useNavigation } from '@react-navigation/native';
import ListScreen from '../../components/common/ListScreen';
import ListRow from '../../components/common/ListRow';
import { useNotifications } from '../../hooks/useNotifications';
import { AppNotification } from '../../types/NotificationTypes';
import { resolveNotificationStyle } from '../../assets/notificationCategories';
import { formatRelativeTime } from '../../utils/formatRelativeTime';

export default function NotificationScreen() {
    const navigation = useNavigation()
    const { data, loading, error, reload } = useNotifications()

    return (
        <ListScreen<AppNotification>
            title="Notifications"
            onBack={() => navigation.goBack()}
            items={data}
            loading={loading}
            error={error}
            onRetry={reload}
            keyExtractor={(item) => item.id}
            footerText="You are all updated!"
            renderItem={(item) => {
                const style = resolveNotificationStyle(item.category)
                return (
                    <ListRow
                        title={item.title}
                        body={item.body}
                        meta={formatRelativeTime(item.createdAt)}
                        icon={style.icon}
                        badgeColor={style.color}
                        unread={!item.read}
                    />
                )
            }}
        />
    )
}
