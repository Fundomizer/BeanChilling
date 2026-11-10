import { Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FormScreen from '../../components/common/FormScreen';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { useUserProfile } from '../../hooks/useUserProfile';
import { UserProfile } from '../../types/ProfileTypes';
import { COLORS } from '../../styles/theme';
import { profileFormStyles as styles } from '../../styles/profile/profileFormStyle';

interface ProfileField {
    key: Exclude<keyof UserProfile, 'showContact'>;
    label: string;
    keyboardType?: 'default' | 'email-address' | 'phone-pad';
}

/**
 * Field order follows Figma "Edit Information". The personal address and
 * city were dropped in the redesign (nothing in the app shows them); a value
 * already saved is kept as it is.
 */
const FIELDS: ProfileField[] = [
    { key: 'fullName', label: 'Full name' },
    { key: 'email', label: 'Email', keyboardType: 'email-address' },
    { key: 'phoneNumber', label: 'Phone number', keyboardType: 'phone-pad' },
];

export default function EditInformationScreen() {
    const navigation = useNavigation();
    const { data, loading, error, saving, saveFailure, reload, change, save } = useUserProfile();

    async function handleSave() {
        if (await save()) navigation.goBack();
    }

    return (
        <FormScreen
            title="Edit information"
            onBack={() => navigation.goBack()}
            loading={loading}
            error={error}
            onRetry={reload}
            hasData={Boolean(data)}
            saveError={saveFailure}
            actions={
                <ActionButton
                    label="Save changes"
                    icon="check"
                    tone="brand"
                    shape="pill"
                    height={56}
                    onPress={handleSave}
                    loading={saving}
                />
            }
        >
            {FIELDS.map((field) => (
                <FormField key={field.key} label={field.label}>
                    <AppTextInput
                        value={data?.[field.key] ?? ''}
                        onChangeText={(text) => change(field.key, text)}
                        keyboardType={field.keyboardType}
                        // Stops the keyboard capitalizing the first letter of an
                        // email as the farmer types it (harmless with the DB's
                        // case-insensitive collation, but looks wrong if anyone
                        // reads it back, e.g. on the admin side).
                        autoCapitalize={field.keyboardType === 'email-address' ? 'none' : undefined}
                        mode="flat"
                    />
                </FormField>
            ))}

            <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Show my email and phone number to roasters on my farm pages</Text>
                <Switch
                    value={data?.showContact ?? true}
                    onValueChange={(value) => change('showContact', value)}
                    // Off track in the border tone (about 6:1 on white): the pale one was 1.2:1 and the switch vanished (QA 2026-11-09, U6)
                    trackColor={{ true: COLORS.rdPrimary, false: COLORS.rdBorder }}
                    thumbColor={COLORS.rdCard}
                    accessibilityLabel="Show my email and phone number to roasters"
                />
            </View>
            <Text style={styles.switchHint}>
                On: roasters see your email and phone on your farm pages. Off: they see your name only.
            </Text>
        </FormScreen>
    );
}
