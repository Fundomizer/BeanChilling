import { useState } from 'react';
import { Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FormScreen from '../../components/common/FormScreen';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { retryPreferredBase } from '../../services/apiClient';
import { getApiBaseOverride, setApiBaseOverride } from '../../services/apiBaseOverride';
import { learnServerId } from '../../services/serverIdentity';
import { API_BASE } from '../../utils/loadEnv';
import { formFieldStyles } from '../../styles/common/formFieldStyle';

/**
 * Alpha-only escape hatch, not part of the thesis's documented Settings
 * screen (Figma frames 505:455/644:5768) -- reached instead from a separate
 * link there. Lets a tester point the app at a new home-server URL (e.g.
 * after the free Cloudflare quick tunnel restarts with a different address)
 * without needing a new release APK. See apiBaseOverride.ts.
 */
export default function ServerConnectionScreen() {
    const navigation = useNavigation();
    const [url, setUrl] = useState(getApiBaseOverride() ?? '');
    const [savedMessage, setSavedMessage] = useState<string | null>(null);

    async function handleSave() {
        await setApiBaseOverride(url);
        retryPreferredBase();
        // Choosing an address is choosing a server: remember who answers there
        learnServerId({ replace: true });
        setSavedMessage('Saved. The app will use this address starting with the next request.');
    }

    async function handleReset() {
        await setApiBaseOverride(null);
        retryPreferredBase();
        learnServerId({ replace: true });
        setUrl('');
        setSavedMessage(`Reset to the built-in default (${API_BASE}).`);
    }

    return (
        <FormScreen
            title="Server connection"
            onBack={() => navigation.goBack()}
            actions={
                <>
                    <ActionButton label="Save" icon="check" tone="brand" shape="pill" height={56} onPress={handleSave} />
                    <ActionButton label="Reset to default" icon="restore" tone="brandOutline" shape="pill" height={56} onPress={handleReset} />
                </>
            }
        >
            <Text style={formFieldStyles.label}>
                Only change this if a teammate tells you the server address changed. It's
                built into the app as {API_BASE}, but that can be overridden here without
                installing a new version.
            </Text>

            <FormField label="Server URL">
                <AppTextInput
                    value={url}
                    onChangeText={(text) => { setUrl(text); setSavedMessage(null) }}
                    mode="flat"
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder={API_BASE}
                />
            </FormField>

            {savedMessage && <Text style={formFieldStyles.label}>{savedMessage}</Text>}
        </FormScreen>
    );
}
