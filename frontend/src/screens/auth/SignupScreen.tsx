import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { ScrollView, Text, View } from "react-native";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import ActionButton from "../../components/common/ActionButton";
import ActionBar from "../../components/common/ActionBar";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { AuthStackParams } from "../../types/navigationTypes";

import { useState } from "react";
import AppCheckbox from "../../components/wrappers/AppCheckbox";
import AppTextInput from "../../components/wrappers/AppTextInput";
import AuthCornerArt from "../../components/forms/AuthCornerArt";
import { useAuth } from "../../hooks/useAuth";
import { authStyles } from "../../styles/auth/authSharedStyle";
import { COLORS } from "../../styles/theme";
import TermsModal from "@/components/forms/TermsModal";


type SignupNavProp = StackNavigationProp<AuthStackParams, 'Signup'>

export default function SignupScreen() {

    const navigation = useNavigation<SignupNavProp>();
    // Keeps the fixed buttons clear of the phone's navigation bar
    const bottomSpace = useBottomSafeSpace();
    const { signup, submitting, error: apiError } = useAuth();
    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [agreeTermsCons, setAgreeTermsCons] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)
    const [termsVisible, setTermsVisible] = useState(false)

    function handleGoToLoginPress() {
        navigation.navigate("Login")
    }

    async function handleSignup() {
        if (!firstName || !lastName || !email || !password) {
            setFormError('Please fill in every field and agree to the terms and policies.')
            return
        }
        if (password !== confirmPassword) {
            setFormError('Passwords do not match.')
            return
        }
        if (!agreeTermsCons) {
            setFormError('Please agree to the Terms and Privacy Policy.')
            return
        }

        setFormError(null)
        const ok = await signup(firstName, lastName, email, password)
        if (ok) navigation.navigate('Home')
    }

    function handleCheckboxPress() {
        // Unchecking is instant; checking has to go through the terms first
        if (agreeTermsCons) {
            setAgreeTermsCons(false)
            return
        }
        setTermsVisible(true)
    }

    function handleAcceptTerms() {
        setAgreeTermsCons(true)
        setTermsVisible(false)
    }

    function handleDeclineTerms() {
        setTermsVisible(false)
    }

    const displayedError = formError ?? apiError

    return (
        <View style={authStyles.screen}>
            <AuthCornerArt />
            <ScrollView contentContainerStyle={authStyles.content} keyboardShouldPersistTaps="handled">
            <Text style={authStyles.title}>Create an account</Text>

            <View style={authStyles.fields}>
                <AppTextInput
                    placeholder="First name"
                    onChangeText={setFirstName}
                    leftIcon={require('../../assets/icons/personCheckIcon.png')}
                />
                <AppTextInput
                    placeholder="Last name"
                    onChangeText={setLastName}
                    leftIcon={require('../../assets/icons/personCheckIcon.png')}
                />
                <AppTextInput
                    placeholder="Email"
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    leftIcon={require('../../assets/icons/mailIcon.png')}
                />
                <AppTextInput
                    placeholder="Password"
                    isSensitive={true}
                    onChangeText={setPassword}
                    leftIcon={require('../../assets/icons/lockIcon.png')}
                />
                <AppTextInput
                    placeholder="Confirm password"
                    isSensitive={true}
                    onChangeText={setConfirmPassword}
                    leftIcon={require('../../assets/icons/lockIcon.png')}
                />
            </View>

            <View style={authStyles.agreeRow}>
                <AppCheckbox
                    status={agreeTermsCons ? 'checked' : 'unchecked'}
                    onPress={handleCheckboxPress}
                    label="I agree to all Terms and Policies"
                    position="leading"
                />
                <TermsModal visible={termsVisible} onAgree={handleAcceptTerms} onDecline={handleDeclineTerms} />
            </View>

            {displayedError && (
                <View style={authStyles.errorRow}>
                    <MaterialDesignIcons name="alert-circle-outline" size={20} color={COLORS.dangerInk} />
                    <Text style={authStyles.errorText}>{displayedError}</Text>
                </View>
            )}

            <Text style={authStyles.switchLine}>
                {'Already have an account?  '}
                <Text onPress={handleGoToLoginPress} style={authStyles.switchLink}>Sign in</Text>
            </Text>
            </ScrollView>

            {/* Fixed at the bottom: the form is long, and the keyboard covers its end */}
            <ActionBar bottomSpace={bottomSpace} style={authStyles.actionBar}>
                <ActionButton
                    label="Sign up"
                    tone="brand"
                    shape="pill"
                    height={56}
                    onPress={handleSignup}
                    loading={submitting}
                    disabled={submitting}
                />
            </ActionBar>
        </View>
    )
}
