import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { ImageBackground, View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";

import { useState } from "react";
import { Button, Text } from "react-native-paper";
import AppCheckbox from "../../components/wrappers/AppCheckbox";
import AppDropdown from "../../components/wrappers/AppDropdown";
import AppTextInput from "../../components/wrappers/AppTextInput";
import { authSharedStyles } from "../../styles/auth/authSharedStyle";
import { signupscrnStyle } from "../../styles/auth/signupScreenStyle";
import { useAuth } from "../../hooks/useAuth";
import { SelfRegisterableRole } from "../../types/AuthTypes";


type SignupNavProp = StackNavigationProp<AuthStackParams, 'Signup'>

// Matches the backend's UserType.SELF_REGISTERABLE -- System Administrator
// isn't offered here, since those accounts are provisioned separately (the
// `flask create-admin` CLI command), not self-registered. Also drops the
// "Both" option the mockup/placeholder list had: the schema stores one role
// per account, so "Both" has nothing to actually register as.
const ROLES: { label: string, value: SelfRegisterableRole }[] = [
    { label: 'Coffee Farmer', value: 'farm_owner' },
    { label: 'Coffee Roaster', value: 'coffee_roaster' },
]

export default function SignupScreen() {

    const navigation = useNavigation<SignupNavProp>();
    const { signup, submitting, error: apiError } = useAuth();
    // The Figure 7 mockup only shows Email/Password/Confirm Password/Role,
    // but the `user` table requires first_name and last_name (NOT NULL) --
    // so these two fields are added here rather than sending blank names.
    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [role, setRole] = useState<SelfRegisterableRole | undefined>(undefined)
    const [agreeTermsCons, setAgreeTermsCons] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)

    function handleGoToLoginPress() {
        navigation.navigate("Login")
    }

    async function handleSignup() {
        if (!firstName || !lastName || !email || !password || !role) {
            setFormError('Please fill in every field and choose a role.')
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
        const ok = await signup(firstName, lastName, email, password, role)
        if (ok) navigation.navigate('Home')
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
                        <AppDropdown
                            // These first 4 fields are needed
                            labelField='label'
                            valueField='value'
                            data={ROLES}
                            value={role}
                            onChange={(item) => setRole(item.value)}
                            placeholder='Choose Role'
                            leftIcon={require('../../assets/icons/personCheckIcon.png')}
                        />

                        <View>
                            <AppCheckbox
                                status={agreeTermsCons ? 'checked' : 'unchecked'}
                                onPress={() => { setAgreeTermsCons(!agreeTermsCons) }}
                                label="I agree to all Terms and Policies"
                                position="leading"
                                labelStyle={authSharedStyles.nonFormText}
                            >
                            </AppCheckbox>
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
