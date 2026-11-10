import { ComponentRef, useRef } from "react";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Pressable, ScrollView, Text, View } from "react-native";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import ActionButton from "../../components/common/ActionButton";
import ActionBar from "../../components/common/ActionBar";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { useKeyboardOverlap } from "../../hooks/useKeyboardOverlap";
import { AuthStackParams } from "../../types/navigationTypes";

import { useState } from "react";
import AppCheckbox from "../../components/wrappers/AppCheckbox";
import AppTextInput from "../../components/wrappers/AppTextInput";
import AuthCornerArt from "../../components/forms/AuthCornerArt";
import { useAuth } from "../../hooks/useAuth";
import { authStyles } from "../../styles/auth/authSharedStyle";
import { COLORS } from "../../styles/theme";
import TermsModal from "@/components/forms/TermsModal";
import { openOwnerHome } from "../../navigation/openOwnerHome";


type SignupNavProp = StackNavigationProp<AuthStackParams, 'Signup'>

export default function SignupScreen() {

    const navigation = useNavigation<SignupNavProp>();
    // Keeps the fixed buttons clear of the phone's navigation bar
    const safeSpace = useBottomSafeSpace();
    // The keyboard can be drawn over the bottom of the screen (edge to edge):
    // pad past it so Confirm password and the Sign up button stay visible
    const rootRef = useRef<ComponentRef<typeof View>>(null);
    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
    const keyboard = useKeyboardOverlap(rootRef, scrollRef);
    const bottomSpace = keyboard ? 0 : safeSpace;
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
            setFormError('Fill in every field.')
            return
        }
        if (password.length < 8) {
            setFormError('Use at least 8 characters for the password.')
            return
        }
        if (password !== confirmPassword) {
            setFormError('Passwords do not match.')
            return
        }
        if (!agreeTermsCons) {
            setFormError('Agree to the Terms and Privacy Policy to continue.')
            return
        }

        setFormError(null)
        const ok = await signup(firstName, lastName, email, password)
        if (ok) openOwnerHome(navigation)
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
        <View ref={rootRef} style={[authStyles.screen, keyboard ? { paddingBottom: keyboard } : null]}>
            <AuthCornerArt />
            <ScrollView ref={scrollRef} contentContainerStyle={authStyles.content} keyboardShouldPersistTaps="handled">
            <Text style={authStyles.title}>Create a farm owner account</Text>

            <View style={authStyles.fields}>
                <AppTextInput
                    label="First name"
                    maxLength={255}
                    onChangeText={setFirstName}
                    leftIcon={require('../../assets/icons/personCheckIcon.png')}
                />
                <AppTextInput
                    label="Last name"
                    maxLength={255}
                    onChangeText={setLastName}
                    leftIcon={require('../../assets/icons/personCheckIcon.png')}
                />
                <AppTextInput
                    label="Email"
                    maxLength={255}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    leftIcon={require('../../assets/icons/mailIcon.png')}
                />
                <AppTextInput
                    label="Password"
                    maxLength={128}
                    isSensitive={true}
                    onChangeText={setPassword}
                    leftIcon={require('../../assets/icons/lockIcon.png')}
                />
                {/* The server's rule, said before Sign up instead of after (QA 2026-11-09, B10) */}
                <Text style={authStyles.fieldHint}>At least 8 characters.</Text>
                <AppTextInput
                    label="Confirm password"
                    maxLength={128}
                    isSensitive={true}
                    onChangeText={setConfirmPassword}
                    leftIcon={require('../../assets/icons/lockIcon.png')}
                />
            </View>

            <View style={authStyles.agreeRow}>
                <AppCheckbox
                    status={agreeTermsCons ? 'checked' : 'unchecked'}
                    onPress={handleCheckboxPress}
                    label="I agree to the Terms and Privacy Policy"
                    position="leading"
                    style={authStyles.agreeCheckbox}
                    labelStyle={authStyles.agreeLabel}
                />
                <TermsModal visible={termsVisible} onAgree={handleAcceptTerms} onDecline={handleDeclineTerms} />
            </View>

            {displayedError && (
                <View style={authStyles.errorRow}>
                    <MaterialDesignIcons name="alert-circle-outline" size={20} color={COLORS.dangerInk} />
                    <Text style={authStyles.errorText}>{displayedError}</Text>
                </View>
            )}

            {/* The whole line is the link, 48dp tall (U5) */}
            <Pressable onPress={handleGoToLoginPress} style={authStyles.switchRow} accessibilityRole="link" accessibilityLabel="Sign in">
                <Text style={authStyles.switchLine}>
                    {'Already have an account?  '}
                    <Text style={authStyles.switchLink}>Sign in</Text>
                </Text>
            </Pressable>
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
