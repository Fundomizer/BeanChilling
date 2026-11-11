import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import FormScreen from '../../components/common/FormScreen';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { useDeleteAccount } from '../../hooks/useDeleteAccount';
import { useResource } from '../../hooks/useResource';
import { getFarms } from '../../services/farms/getFarms';
import { RootStackParams } from '../../types/navigationTypes';
import { profileFormStyles as styles } from '../../styles/profile/profileFormStyle';

/** What the owner types to show they mean it (Figma "Settings · Delete account"). */
const CONFIRM_WORD = 'CONFIRM';

/**
 * Settings > Delete account and data. Says exactly what goes, then asks for
 * CONFIRM and the password before deleting on the server. Afterwards the app
 * is back where it opens without an account: Coffee farms.
 */
export default function DeleteAccountScreen() {
    const navigation = useNavigation<StackNavigationProp<RootStackParams>>();
    const { remove, submitting, error } = useDeleteAccount();
    const fetchFarms = useCallback((signal?: AbortSignal) => getFarms(signal), []);
    const { data: farms } = useResource(fetchFarms, "Couldn't load your farms");
    const [typed, setTyped] = useState('');
    const [password, setPassword] = useState('');
    const [formError, setFormError] = useState<string | null>(null);

    const owned = (farms ?? []).filter((farm) => farm.access === 'owner').length;
    // "your 0 farms with their trees" for an owner with none (QA 2026-11-09, B11)
    const farmsLine = owned === 0 ? null : owned === 1 ? 'your farm with its trees' : `your ${owned} farms with their trees`;

    async function handleDelete() {
        if (typed.trim() !== CONFIRM_WORD) {
            setFormError(`Type ${CONFIRM_WORD} to continue.`);
            return;
        }
        if (!password) {
            setFormError('Enter your password to continue.');
            return;
        }
        setFormError(null);
        if (await remove(password)) navigation.reset({ index: 0, routes: [{ name: 'GuestFarms' }] });
    }

    return (
        <FormScreen
            title="Delete account"
            onBack={() => navigation.goBack()}
            saveError={formError ?? error}
            actions={
                <ActionButton
                    label="Delete account"
                    icon="trash-can-outline"
                    tone="danger"
                    shape="pill"
                    height={56}
                    onPress={handleDelete}
                    loading={submitting}
                />
            }
        >
            <View style={styles.card}>
                <Text style={styles.cardTitle}>Delete your account?</Text>
                <Text style={styles.cardBody}>
                    {(farmsLine
                        ? `This permanently removes your account, ${farmsLine} and harvest records, and your contact details. `
                        : 'This permanently removes your account and your contact details. ')
                        + "Printed QR tags will stop working. You can't undo this."}
                </Text>
            </View>
            <FormField label={`Type ${CONFIRM_WORD} to continue`}>
                <AppTextInput value={typed} onChangeText={setTyped} autoCapitalize="characters" mode="flat" accessibilityLabel={`Type ${CONFIRM_WORD} to continue`} />
            </FormField>
            <FormField label="Your password">
                <AppTextInput value={password} onChangeText={setPassword} isSensitive mode="flat" accessibilityLabel="Your password" />
            </FormField>
        </FormScreen>
    );
}
