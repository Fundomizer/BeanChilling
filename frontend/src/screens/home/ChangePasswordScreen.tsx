import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import FormScreen from '../../components/common/FormScreen';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { useChangePassword } from '../../hooks/useChangePassword';

/**
 * Figure 25/40 ("Change Password"): current password for verification, then
 * a new one, confirmed by typing it twice. The confirmation only ever gets
 * compared on-device -- same as SignupScreen, it's never sent to the backend.
 */
export default function ChangePasswordScreen() {
    const navigation = useNavigation();
    const { change, submitting, error: apiError } = useChangePassword();

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [formError, setFormError] = useState<string | null>(null);

    async function handleSave() {
        if (!currentPassword || !newPassword || !confirmNewPassword) {
            setFormError('Please fill in every field.');
            return;
        }
        if (newPassword !== confirmNewPassword) {
            setFormError('New passwords do not match.');
            return;
        }

        setFormError(null);
        if (await change(currentPassword, newPassword)) navigation.goBack();
    }

    return (
        <FormScreen
            title="Change Password"
            onBack={() => navigation.goBack()}
            saveError={formError ?? apiError}
            actions={
                <ActionButton
                    label="Change Password"
                    icon="check"
                    onPress={handleSave}
                    loading={submitting}
                />
            }
        >
            <FormField label="Current Password">
                <AppTextInput
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    isSensitive
                    mode="flat"
                />
            </FormField>

            <FormField label="New Password">
                <AppTextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    isSensitive
                    mode="flat"
                />
            </FormField>

            <FormField label="Confirm New Password">
                <AppTextInput
                    value={confirmNewPassword}
                    onChangeText={setConfirmNewPassword}
                    isSensitive
                    mode="flat"
                />
            </FormField>
        </FormScreen>
    );
}
