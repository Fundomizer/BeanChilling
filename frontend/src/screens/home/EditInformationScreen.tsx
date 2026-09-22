import { useNavigation } from '@react-navigation/native';
import FormScreen from '../../components/common/FormScreen';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { useUserProfile } from '../../hooks/useUserProfile';
import { UserProfile } from '../../types/ProfileTypes';

interface ProfileField {
    key: keyof UserProfile;
    label: string;
    keyboardType?: 'default' | 'email-address' | 'phone-pad';
}

/** Field order follows Figma frame 507:549. */
const FIELDS: ProfileField[] = [
    { key: 'fullName', label: 'Full Name' },
    { key: 'email', label: 'Email', keyboardType: 'email-address' },
    { key: 'phoneNumber', label: 'Phone Number', keyboardType: 'phone-pad' },
    { key: 'address', label: 'Address' },
    { key: 'cityProvince', label: 'City/Province' },
];

export default function EditInformationScreen() {
    const navigation = useNavigation();
    const { data, loading, error, saving, saveFailure, reload, change, save } = useUserProfile();

    async function handleSave() {
        if (await save()) navigation.goBack();
    }

    return (
        <FormScreen
            title="Edit Information"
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
        </FormScreen>
    );
}
