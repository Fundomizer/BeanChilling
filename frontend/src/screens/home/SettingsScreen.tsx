import { Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import ScreenHeader from '../../components/common/ScreenHeader';
import AsyncState from '../../components/common/AsyncState';
import { useNotificationSettings } from '../../hooks/useNotificationSettings';
import { COLORS } from '../../styles/theme';
import { settingsScreenStyles } from '../../styles/settings/settingsScreenStyle';

/**
 * Reached from the gear in the profile header.
 *
 * Figma frames 505:455 (farmer) and 644:5768 (roaster) show one master switch
 * with the topics it covers listed beneath. The topics come from the backend
 * because they differ by role.
 */
export default function SettingsScreen() {
    const navigation = useNavigation();
    const { data, loading, error, reload, toggle } = useNotificationSettings();

    return (
        <View style={settingsScreenStyles.root}>
            <ScreenHeader title="Settings" left="back" onLeftPress={() => navigation.goBack()} />

            <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                <View style={settingsScreenStyles.content}>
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
                </View>
            </AsyncState>
        </View>
    );
}
