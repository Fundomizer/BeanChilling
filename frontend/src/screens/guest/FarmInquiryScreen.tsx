import { useState } from 'react';
import { Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ActionButton from '../../components/common/ActionButton';
import FormField from '../../components/common/FormField';
import FormScreen from '../../components/common/FormScreen';
import AppTextInput from '../../components/wrappers/AppTextInput';
import { ApiError, ServerUnreachableError } from '../../services/apiClient';
import { checkInquiry, InquiryDraft, sendInquiry } from '../../services/inquiries/inquiries';
import { RootStackParams } from '../../types/navigationTypes';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS } from '../../styles/theme';
import { farmInquiryStyles as styles } from '../../styles/guest/farmInquiryStyle';

type FarmInquiryRoute = RouteProp<RootStackParams, 'FarmInquiry'>;

/**
 * "Contact the farm" for a roaster without an account: a short message the
 * owner reads under Profile > Inquiries and answers by the email or phone
 * number left here. Works whether or not the owner shares their own details,
 * so a farm page never ends without a way to reach its owner.
 */
export default function FarmInquiryScreen() {
    const navigation = useNavigation()
    const { farmId, farmName } = useRoute<FarmInquiryRoute>().params
    const [draft, setDraft] = useState<InquiryDraft>({ name: '', contact: '', message: '' })
    const [tried, setTried] = useState(false)
    const [sending, setSending] = useState(false)
    const [failure, setFailure] = useState<string | null>(null)
    const [sent, setSent] = useState(false)

    const problems = tried ? checkInquiry(draft) : {}

    function change(field: keyof InquiryDraft, value: string) {
        setDraft((current) => ({ ...current, [field]: value }))
    }

    async function handleSend() {
        setTried(true)
        if (Object.keys(checkInquiry(draft)).length > 0) return
        setSending(true)
        setFailure(null)
        try {
            await sendInquiry(farmId, draft)
            setSent(true)
        } catch (cause) {
            setFailure(
                cause instanceof ServerUnreachableError ? "You're offline. Your message is still here; send it when you're back online."
                    : cause instanceof ApiError && cause.status === 429 ? "You've sent several messages just now. Try again in an hour."
                        : "Couldn't send the message. Try again.",
            )
        } finally {
            setSending(false)
        }
    }

    if (sent) {
        return (
            <FormScreen
                title="Message sent"
                onBack={() => navigation.goBack()}
                actions={
                    <ActionButton label="Back to the farm" tone="brand" shape="pill" height={56} onPress={() => navigation.goBack()} />
                }
            >
                <View style={styles.sent}>
                    <MaterialDesignIcons name="email-check-outline" size={48} color={COLORS.rdPrimary} />
                    <Text style={roasterStyles.titleSmall}>{`Sent to the owner of ${farmName}`}</Text>
                    <Text style={[roasterStyles.bodySecondary, styles.center]}>
                        {`They'll reply to ${draft.contact.trim()} when they read it.`}
                    </Text>
                </View>
            </FormScreen>
        )
    }

    return (
        <FormScreen
            title="Contact the farm"
            onBack={() => navigation.goBack()}
            saveError={failure}
            actions={
                <ActionButton label="Send message" icon="send" tone="brand" shape="pill" height={56} onPress={handleSend} loading={sending} />
            }
        >
            <Text style={[roasterStyles.bodySecondary, styles.intro]}>
                {`Write to the owner of ${farmName}. They see your message in the app and reply to the email or phone number you give.`}
            </Text>

            <FormField label="Your name or roastery" required error={problems.name}>
                <AppTextInput value={draft.name} onChangeText={(text) => change('name', text)} placeholder="For example Pico Roasters" mode="flat" maxLength={100} />
            </FormField>

            <FormField label="Email or phone for the reply" required error={problems.contact}>
                <AppTextInput
                    value={draft.contact}
                    onChangeText={(text) => change('contact', text)}
                    placeholder="you@example.com or 0917 123 4567"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    mode="flat"
                    maxLength={255}
                />
            </FormField>

            <FormField label="Message" required error={problems.message} helper={`${draft.message.length} / 1000`}>
                <AppTextInput
                    value={draft.message}
                    onChangeText={(text) => change('message', text)}
                    placeholder="For example: Which varieties grow on your farm, and when do you usually harvest?"
                    mode="flat"
                    multiline
                    maxLength={1000}
                />
            </FormField>
        </FormScreen>
    )
}
