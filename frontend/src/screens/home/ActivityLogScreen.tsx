import { useNavigation } from '@react-navigation/native';
import ListScreen from '../../components/common/ListScreen';
import ListRow from '../../components/common/ListRow';
import { useActivityLogs } from '../../hooks/useActivityLogs';
import { ActivityLog } from '../../types/ActivityLogTypes';
import { resolveActivityIcon } from '../../assets/activityCategories';
import { formatRelativeTime } from '../../utils/formatRelativeTime';

export default function ActivityLogScreen() {
    const navigation = useNavigation()
    const { data, loading, error, reload } = useActivityLogs()

    return (
        <ListScreen<ActivityLog>
            title="Activity Logs"
            onBack={() => navigation.goBack()}
            items={data}
            loading={loading}
            error={error}
            onRetry={reload}
            keyExtractor={(item) => item.id}
            footerText="You are all updated!"
            renderItem={(item) => (
                // No badge colour: the designs show plain glyphs here, unlike
                // notifications.
                <ListRow
                    title={item.title}
                    body={item.description}
                    meta={formatRelativeTime(item.createdAt)}
                    icon={resolveActivityIcon(item.category)}
                />
            )}
        />
    )
}
