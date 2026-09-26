import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { HomeTabParams, RootStackParams } from '../../types/navigationTypes';
import DashboardHeader from '../../components/dashboard/DashboardHeader';
import NotificationBell from '../../components/dashboard/NotificationBell';
import SectionHeading from '../../components/common/SectionHeading';
import StatGrid from '../../components/dashboard/StatGrid';
import ActionButton, { ActionTone } from '../../components/common/ActionButton';
import ListRow from '../../components/common/ListRow';
import AsyncState from '../../components/common/AsyncState';
import { useDashboard } from '../../hooks/useDashboard';
import { useActivityLogs } from '../../hooks/useActivityLogs';
import { useNotifications } from '../../hooks/useNotifications';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { retryPreferredBase } from '../../services/apiClient';
import { resolveStatGlyph } from '../../assets/dashboardGlyphs';
import { resolveActivityDot } from '../../assets/activityCategories';
import { greetingForTime } from '../../utils/greetingForTime';
import { formatRelativeTime } from '../../utils/formatRelativeTime';
import { activityPreviewLines } from '../../utils/activityPreview';
import { COLORS } from '../../styles/theme';
import { dashboardScreenStyles } from '../../styles/dashboard/dashboardScreenStyle';

type DashboardNavProp = CompositeNavigationProp<
    BottomTabNavigationProp<HomeTabParams, 'Home'>,
    StackNavigationProp<RootStackParams>
>

/** How many activity rows fit under the dashboard before it needs scrolling. */
const ACTIVITY_PREVIEW_COUNT = 3

export default function DashboardScreen() {
    const navigation = useNavigation<DashboardNavProp>()
    const { dashboard, reloadDashboard } = useDashboard()
    const activity = useActivityLogs()
    const notifications = useNotifications()

    // The tiles and the activity preview change whenever a farm, tree or
    // harvest is added elsewhere, and this tab stays mounted underneath.
    useRefreshOnFocus(reloadDashboard)
    // Coming back from the notifications page puts the bell's count right
    useRefreshOnFocus(activity.reload)
    useRefreshOnFocus(notifications.reload)

    /**
     * Where each quick action goes. Ids come from the backend, routes are the
     * app's business - the same split the drawer uses for its menu items.
     */
    /** Each action's fill. The ids come from the backend, the colour is ours. */
    const ACTION_TONES: Partial<Record<string, ActionTone>> = {
        'log-harvest': 'harvest',
        'scan-leaf': 'accent',
    }

    const ACTION_HANDLERS: Partial<Record<string, () => void>> = {
        'log-harvest': () => navigation.navigate('HarvestForm', { harvestId: '' }),
        'scan-leaf': () => navigation.navigate('Scanner'),
    }

    function reloadAll() {
        // Pull-to-refresh also re-checks the home server: if a previous
        // request fell back to the local backend, this makes the next
        // request try the tunnel again instead of staying stuck on local
        // until some unrelated request happens to fail on its own.
        retryPreferredBase()
        reloadDashboard()
        activity.reload()
        notifications.reload()
    }

    return (
        // App.tsx already wraps the tree in SafeAreaView, so no inset here
        <View style={dashboardScreenStyles.root}>
            <ScrollView
                contentContainerStyle={dashboardScreenStyles.content}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={dashboard.loading && dashboard.data !== null}
                        onRefresh={reloadAll}
                        tintColor={COLORS.brandText}
                    />
                }
            >
                <DashboardHeader
                    wordmark="BeanChilling"
                    greeting={greetingForTime()}
                    userName={dashboard.data?.userName ?? ''}
                    contextLine={dashboard.data?.contextLine ?? ''}
                    right={
                        <NotificationBell
                            unread={notifications.unreadCount}
                            onPress={() => navigation.navigate('Notifications')}
                        />
                    }
                />

                <View style={dashboardScreenStyles.gutter}>
                    <View style={dashboardScreenStyles.section}>
                        <SectionHeading title="Analytics" variant="label" />

                        <AsyncState
                            loading={dashboard.loading}
                            error={dashboard.error}
                            onRetry={reloadDashboard}
                            hasData={Boolean(dashboard.data)}
                        >
                            {dashboard.data && dashboard.data.stats.length > 0 ? (
                                <StatGrid stats={dashboard.data.stats} variant="compact" />
                            ) : (
                                <Text style={dashboardScreenStyles.emptyText}>
                                    Nothing to show yet
                                </Text>
                            )}
                        </AsyncState>
                    </View>

                    {dashboard.data && dashboard.data.quickActions.length > 0 && (
                        <View style={dashboardScreenStyles.section}>
                            <SectionHeading title="Quick Actions" variant="label" />

                            <View style={dashboardScreenStyles.quickActionRow}>
                                {dashboard.data.quickActions.map((action) => (
                                    <ActionButton
                                        key={action.id}
                                        layout="tile"
                                        tone={ACTION_TONES[action.id] ?? 'primary'}
                                        label={action.label}
                                        icon={resolveStatGlyph(action.iconKey)}
                                        onPress={ACTION_HANDLERS[action.id] ?? (() => {})}
                                    />
                                ))}
                            </View>
                        </View>
                    )}

                    <View style={dashboardScreenStyles.section}>
                        <SectionHeading title="Recent Activity" variant="label" />

                        <AsyncState
                            loading={activity.loading}
                            error={activity.error}
                            onRetry={activity.reload}
                            hasData={Boolean(activity.data)}
                        >
                            <View style={dashboardScreenStyles.activityCard}>
                                {(activity.data ?? [])
                                    .slice(0, ACTIVITY_PREVIEW_COUNT)
                                    .map((log) => {
                                        const { headline, detail } = activityPreviewLines(log)
                                        return (
                                        <ListRow
                                            key={log.id}
                                            variant="compact"
                                            leadingShape="dot"
                                            badgeColor={resolveActivityDot(log.category)}
                                            title={headline}
                                            body={detail}
                                            trailing={
                                                <Text style={dashboardScreenStyles.activityTime}>
                                                    {formatRelativeTime(
                                                        log.createdAt,
                                                        Date.now(),
                                                        'short',
                                                    )}
                                                </Text>
                                            }
                                        />
                                        )
                                    })}
                            </View>
                        </AsyncState>
                    </View>
                </View>
            </ScrollView>
        </View>
    )
}
