import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParams } from '../../types/navigationTypes';
import ScreenHeader from '../../components/common/ScreenHeader';
import SectionHeading from '../../components/common/SectionHeading';
import StatGrid from '../../components/dashboard/StatGrid';
import AsyncState from '../../components/common/AsyncState';
import WeatherCard from '../../components/dashboard/weather/WeatherCard';
import { useDashboard } from '../../hooks/useDashboard';
import { useDrawer } from '../../components/navigation/DrawerProvider';
import { COLORS } from '../../styles/theme';
import { dashboardScreenStyles } from '../../styles/dashboard/dashboardScreenStyle';

type DashboardNavProp = StackNavigationProp<RootStackParams, 'Home'>

export default function DashboardScreen() {
    const navigation = useNavigation<DashboardNavProp>()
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
                        onPress={() => navigation.navigate('Notifications')}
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

                    <AsyncState
                        loading={dashboard.loading}
                        error={dashboard.error}
                        onRetry={reloadDashboard}
                        hasData={Boolean(dashboard.data)}
                    >
                        {dashboard.data && dashboard.data.stats.length > 0 ? (
                            <StatGrid stats={dashboard.data.stats} />
                        ) : (
                            <Text style={dashboardScreenStyles.emptyText}>Nothing to show yet</Text>
                        )}
                    </AsyncState>
                </View>
            </ScrollView>
        </View>
    )
}
