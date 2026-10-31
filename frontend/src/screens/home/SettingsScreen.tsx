import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ScreenHeader from '../../components/common/ScreenHeader';
import MenuRow from '../../components/common/MenuRow';
import SectionCard from '../../components/roaster/SectionCard';
import { getAppVersionLabel } from '../../services/appVersion';
import { RootStackParams } from '../../types/navigationTypes';
import { roasterStyles } from '../../styles/roaster/roasterStyles';

type SettingsNavProp = StackNavigationProp<RootStackParams, 'Settings'>;

/**
 * Settings (Figma "Settings"): deleting the account, and what this build is.
 * Notifications were removed with the redesign. Server connection stays: it
 * is how a tester points the app at a new server address, and works while
 * the server is down.
 */
export default function SettingsScreen() {
    const navigation = useNavigation<SettingsNavProp>();

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="Settings" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />

            <ScrollView contentContainerStyle={roasterStyles.body}>
                <SectionCard label="Account and data" card>
                    <MenuRow
                        title="Delete account"
                        detail="Removes your account, farms, trees, harvests and contact details"
                        icon="trash-can-outline"
                        onPress={() => navigation.navigate('DeleteAccount')}
                    />
                </SectionCard>

                <SectionCard label="About" card>
                    <MenuRow title="App version" detail={getAppVersionLabel()} icon="information-outline" />
                    <MenuRow
                        title="Server connection"
                        detail="Change the server address if a teammate shares a new one"
                        icon="server-network"
                        rule
                        chevron
                        onPress={() => navigation.navigate('ServerConnection')}
                    />
                </SectionCard>
            </ScrollView>
        </View>
    );
}
