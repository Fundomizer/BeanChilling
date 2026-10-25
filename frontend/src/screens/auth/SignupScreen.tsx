import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { ImageBackground, View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";

import { useState } from "react";
import { Button, Text } from "react-native-paper";
import AppCheckbox from "../../components/wrappers/AppCheckbox";
import AppTextInput from "../../components/wrappers/AppTextInput";
import { useAuth } from "../../hooks/useAuth";
import { authSharedStyles } from "../../styles/auth/authSharedStyle";
import { signupscrnStyle } from "../../styles/auth/signupScreenStyle";
import TermsModal from "@/components/forms/TermsModal";


type SignupNavProp = StackNavigationProp<AuthStackParams, 'Signup'>

export default function SignupScreen() {

    const navigation = useNavigation<SignupNavProp>();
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
        <View style={authSharedStyles.rootView}
        >
            <ImageBackground
                source={require('../../assets/authAssets/Authbg.png')}
                style={authSharedStyles.background}
            >
                <View style={authSharedStyles.mainView}>
                    <View style={authSharedStyles.formView}>
                        <Text style={signupscrnStyle.header}>Create an Account</Text>
                        <AppTextInput
                            placeholder="First Name"
                            onChangeText={setFirstName}
                            leftIcon={require('../../assets/icons/personCheckIcon.png')}
                        ></AppTextInput>
                        <AppTextInput
                            placeholder="Last Name"
                            onChangeText={setLastName}
                            leftIcon={require('../../assets/icons/personCheckIcon.png')}
                        ></AppTextInput>
                        <AppTextInput
                            placeholder="Email"
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            leftIcon={require('../../assets/icons/mailIcon.png')}
                        ></AppTextInput>
                        <AppTextInput
                            placeholder="Password"
                            isSensitive={true}
                            onChangeText={setPassword}
                            leftIcon={require('../../assets/icons/lockIcon.png')}
                        ></AppTextInput>
                        <AppTextInput
                            placeholder="Confirm Password"
                            isSensitive={true}
                            onChangeText={setConfirmPassword}
                            leftIcon={require('../../assets/icons/lockIcon.png')}
                        ></AppTextInput>

                        <View>
                            <AppCheckbox
                                status={agreeTermsCons ? 'checked' : 'unchecked'}
                                onPress={handleCheckboxPress}
                                label="I agree to all Terms and Policies"
                                position="leading"
                                labelStyle={authSharedStyles.nonFormText}
                            />
                            <TermsModal
                                visible={termsVisible}
                                onAgree={handleAcceptTerms}
                                onDecline={handleDeclineTerms}
                            />
                        </View>

                        {displayedError && <Text style={authSharedStyles.errorText}>{displayedError}</Text>}
                    </View>

                    <Button
                        style={signupscrnStyle.signupButton}
                        labelStyle={signupscrnStyle.signupButtonLabel}
                        disabled={submitting}
                        loading={submitting}
                        onPress={() => { handleSignup() }}> Sign up
                    </Button>

                    <Text
                        style={[authSharedStyles.nonFormText, authSharedStyles.footer]}
                    >Already have an account?
                        <Text
                            onPress={() => handleGoToLoginPress()}
                            style={authSharedStyles.goToOtherText}
                        > Log In</Text>
                    </Text>
                </View>
            </ImageBackground >
        </View >
    )
}
