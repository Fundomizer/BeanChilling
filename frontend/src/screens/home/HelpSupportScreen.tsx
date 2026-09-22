import { useState } from 'react';
import { Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FormScreen from '../../components/common/FormScreen';
import FormField from '../../components/common/FormField';
import ActionButton from '../../components/common/ActionButton';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { useSupportTicket } from '../../hooks/useSupportTicket';
import { formControlStyles } from '../../styles/common/formControlStyle';

/**
 * Figure 26/41 ("Help & Support"): a title and a description of the issue,
 * submitted to the support team. There's no ticket list to return to, so a
 * successful submit clears the form and confirms in place rather than
 * navigating away -- the user can report another issue or go back.
 */
export default function HelpSupportScreen() {
    const navigation = useNavigation();
    const { submit, submitting, error } = useSupportTicket();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);

    async function handleSubmit() {
        if (!title.trim() || !description.trim()) {
            setFormError('Please fill in both fields.');
            return;
        }

        setFormError(null);
        setSubmitted(false);
        if (await submit(title.trim(), description.trim())) {
            setTitle('');
            setDescription('');
            setSubmitted(true);
        }
    }

    return (
        <FormScreen
            title="Help & Support"
            onBack={() => navigation.goBack()}
            saveError={formError ?? error}
            actions={
                <ActionButton
                    label="Submit"
                    icon="check"
                    onPress={handleSubmit}
                    loading={submitting}
                />
            }
        >
            {submitted && (
                <Text style={formControlStyles.confirmation}>
                    Thanks -- your request was submitted.
                </Text>
            )}

            <FormField label="Title">
                <AppTextInput
                    value={title}
                    onChangeText={(text) => {
                        setTitle(text);
                        setSubmitted(false);
                    }}
                    placeholder="Summarize the issue"
                    mode="flat"
                />
            </FormField>

            <FormField label="Description">
                <AppTextInput
                    value={description}
                    onChangeText={(text) => {
                        setDescription(text);
                        setSubmitted(false);
                    }}
                    placeholder="Describe the issue in more detail..."
                    mode="flat"
                    multiline
                    numberOfLines={5}
                    style={formControlStyles.textArea}
                />
            </FormField>
        </FormScreen>
    );
}
