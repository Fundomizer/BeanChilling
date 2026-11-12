import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Snackbar } from 'react-native-paper';
import { exportAllFarms } from '../../services/farms/exportFarm';
import { isFarmOwner } from '../../services/auth/session';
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
    const [exporting, setExporting] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    // Figma redesign: the farmer can take all their records into Excel
    async function handleExport() {
        if (exporting) return;
        setExporting(true);
        setNotice('Making the Excel file…');
        const result = await exportAllFarms();
        setExporting(false);
        setNotice(result.status === 'saved' ? `Saved to ${result.folder} as ${result.fileName}`
            : result.status === 'offline' ? 'Export needs a connection. Try again when online.'
                : `Couldn't export: ${result.reason}`);
    }

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="Settings" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />

            <ScrollView contentContainerStyle={roasterStyles.body}>
                <SectionCard label="Account and data" card>
                    {isFarmOwner() && (
                        <MenuRow
                            title="Export to Excel"
                            detail="Farms, trees and harvests, saved to Downloads"
                            icon="tray-arrow-down"
                            chevron
                            onPress={handleExport}
                        />
                    )}
                    <MenuRow
                        rule={isFarmOwner()}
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
            <Snackbar visible={notice !== null} onDismiss={() => setNotice(null)} duration={Snackbar.DURATION_LONG}>
                {notice ?? ''}
            </Snackbar>
        </View>
    );
}
