import { Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ScreenHeader from '../../components/common/ScreenHeader';
import AsyncState from '../../components/common/AsyncState';
import ListRow from '../../components/common/ListRow';
import { getAppVersionLabel } from '../../services/appVersion';
import { useNotificationSettings } from '../../hooks/useNotificationSettings';
import { RootStackParams } from '../../types/navigationTypes';
import { COLORS } from '../../styles/theme';
import { settingsScreenStyles } from '../../styles/settings/settingsScreenStyle';

type SettingsNavProp = StackNavigationProp<RootStackParams, 'Settings'>;

/**
 * Reached from the gear in the profile header.
 *
 * Figma frames 505:455 (farmer) and 644:5768 (roaster) show one master switch
 * with the topics it covers listed beneath. The topics come from the backend
 * because they differ by role.
 */
export default function SettingsScreen() {
    const navigation = useNavigation<SettingsNavProp>();
    const { data, loading, error, reload, toggle } = useNotificationSettings();

    return (
        <View style={settingsScreenStyles.root}>
            <ScreenHeader title="Settings" left="back" onLeftPress={() => navigation.goBack()} />

            <View style={settingsScreenStyles.content}>
                {/* Only the notification part needs the server. Server Connection
                    below must stay reachable when it is down -- it is how a tester
                    points the app at a new tunnel address. */}
                <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                    <View style={settingsScreenStyles.sectionRow}>
                        <Text style={settingsScreenStyles.sectionTitle}>Notification</Text>
                        <Switch
                            value={data?.enabled ?? false}
                            onValueChange={toggle}
                            trackColor={{
                                true: COLORS.switchTrackOn,
                                false: COLORS.switchTrackOff,
                            }}
                            thumbColor={COLORS.background}
                            accessibilityLabel="Enable notifications"
                        />
                    </View>

                    <View style={settingsScreenStyles.topics}>
                        {(data?.topics ?? []).map((topic) => (
                            <View key={topic} style={settingsScreenStyles.topicRow}>
                                <View style={settingsScreenStyles.bullet} />
                                <Text style={settingsScreenStyles.topicLabel}>{topic}</Text>
                            </View>
                        ))}
                    </View>
                </AsyncState>

                {/* Alpha-only, not part of the Figma design above -- see ServerConnectionScreen.tsx */}
                <View style={settingsScreenStyles.alphaSection}>
                    <Text style={settingsScreenStyles.alphaSectionLabel}>Alpha testing</Text>
                    <ListRow
                        title="Server Connection"
                        body="Change the server address if a teammate shares a new one"
                        icon="server-network"
                        iconColor={COLORS.accentGreen}
                        variant="plain"
                        trailing="chevron"
                        onPress={() => navigation.navigate('ServerConnection')}
                    />
                    <ListRow
                        title="App Version"
                        body={getAppVersionLabel()}
                        icon="information-outline"
                        iconColor={COLORS.accentGreen}
                        variant="plain"
                    />
                </View>
            </View>
        </View>
    );
}
