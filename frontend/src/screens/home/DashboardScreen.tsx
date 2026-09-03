import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons'
import ScreenHeader from '../../components/common/ScreenHeader'
import SectionHeading from '../../components/common/SectionHeading'
import StatGrid from '../../components/dashboard/StatGrid'
import WeatherCard from '../../components/dashboard/weather/WeatherCard'
import { useDashboard } from '../../hooks/useDashboard'
import { useDrawer } from '../../components/navigation/DrawerProvider'
import { COLORS } from '../../styles/theme'
import { dashboardScreenStyles } from '../../styles/dashboard/dashboardScreenStyle'

export default function DashboardScreen() {
    const { dashboard, weather, reloadDashboard, reloadWeather } = useDashboard()
    const drawer = useDrawer()

    function reloadAll() {
        reloadDashboard()
        reloadWeather()
    }

    return (
        // App.tsx already wraps the tree in SafeAreaView, so no inset here
        <View style={dashboardScreenStyles.root}>
            <ScreenHeader
                title="BeanChilling"
                left="menu"
                onLeftPress={drawer.open}
                right={
                    <Pressable
                        hitSlop={12}
                        accessibilityRole="button"
                        accessibilityLabel="Notifications"
                        style={dashboardScreenStyles.headerIcon}
                    >
                        {/* Solid bell to match the design. The unread dot is
                            intentionally omitted until notification state
                            exists on the backend. */}
                        <MaterialDesignIcons name="bell" size={26} color={COLORS.mainTextColor} />
                    </Pressable>
                }
            />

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
                <WeatherCard
                    data={weather.data}
                    loading={weather.loading}
                    error={weather.error}
                    onRetry={reloadWeather}
                />

                <View style={dashboardScreenStyles.section}>
                    <SectionHeading title="Your Dashboard" />

                    {dashboard.loading && !dashboard.data && (
                        <ActivityIndicator color={COLORS.brandText} style={dashboardScreenStyles.loader} />
                    )}

                    {!dashboard.loading && dashboard.error && (
                        <View style={dashboardScreenStyles.stateBlock}>
                            <Text style={dashboardScreenStyles.stateText}>{dashboard.error}</Text>
                            <Pressable onPress={reloadDashboard} hitSlop={8} accessibilityRole="button">
                                <Text style={dashboardScreenStyles.retry}>Try again</Text>
                            </Pressable>
                        </View>
                    )}

                    {dashboard.data && dashboard.data.stats.length === 0 && (
                        <Text style={dashboardScreenStyles.stateText}>Nothing to show yet</Text>
                    )}

                    {dashboard.data && dashboard.data.stats.length > 0 && (
                        <StatGrid stats={dashboard.data.stats} />
                    )}
                </View>
            </ScrollView>
        </View>
    )
}
