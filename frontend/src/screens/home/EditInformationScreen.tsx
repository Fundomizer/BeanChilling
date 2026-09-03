import { ScrollView, View } from 'react-native';
import { Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import ScreenHeader from '../../components/common/ScreenHeader';
import AsyncState from '../../components/common/AsyncState';
import FormField from '../../components/common/FormField';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { useUserProfile } from '../../hooks/useUserProfile';
import { UserProfile } from '../../types/ProfileTypes';
import { editInformationStyles } from '../../styles/profile/editInformationStyle';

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
    const { data, loading, error, saving, reload, change, save } = useUserProfile();

    async function handleSave() {
        const ok = await save();
        if (ok) navigation.goBack();
    }

    return (
        <View style={editInformationStyles.root}>
            <ScreenHeader
                title="Edit Information"
                left="back"
                onLeftPress={() => navigation.goBack()}
            />

            <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                <ScrollView
                    contentContainerStyle={editInformationStyles.content}
                    keyboardShouldPersistTaps="handled"
                >
                    {FIELDS.map((field) => (
                        <FormField key={field.key} label={field.label}>
                            <AppTextInput
                                value={data?.[field.key] ?? ''}
                                onChangeText={(text) => change(field.key, text)}
                                keyboardType={field.keyboardType}
                                mode="flat"
                            />
                        </FormField>
                    ))}

                    <Button
                        onPress={handleSave}
                        disabled={saving}
                        loading={saving}
                        icon="content-save"
                        style={editInformationStyles.saveButton}
                        labelStyle={editInformationStyles.saveLabel}
                    >Save changes</Button>
                </ScrollView>
            </AsyncState>
        </View>
    );
}
