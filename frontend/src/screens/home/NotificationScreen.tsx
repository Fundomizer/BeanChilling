import { FlatList, Text, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import ScreenHeader from '../../components/common/ScreenHeader'
import ListRow from '../../components/common/ListRow'
import AsyncState from '../../components/common/AsyncState'
import { useNotifications } from '../../hooks/useNotifications'
import { AppNotification } from '../../types/NotificationTypes'
import { resolveNotificationStyle } from '../../assets/notificationCategories'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import { notificationScreenStyles } from '../../styles/notifications/notificationScreenStyle'

export default function NotificationScreen() {
    const navigation = useNavigation()
    const { data, loading, error, reload } = useNotifications()

    function renderItem({ item }: { item: AppNotification }) {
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
    }

    return (
        <View style={notificationScreenStyles.root}>
            <ScreenHeader title="Notifications" left="back" onLeftPress={() => navigation.goBack()} />

            <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                <FlatList
                    data={data ?? []}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    // The designs show this below the list rather than only when
                    // empty, so it reads as an end-of-list marker either way.
                    ListFooterComponent={
                        <Text style={notificationScreenStyles.endOfList}>You are all updated!</Text>
                    }
                    contentContainerStyle={notificationScreenStyles.list}
                />
            </AsyncState>
        </View>
    )
}
