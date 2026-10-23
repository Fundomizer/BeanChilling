import { CompositeNavigationProp, useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useState } from "react";
import { ImageBackground, View } from "react-native";
import { Button, Text } from "react-native-paper";
import AppCheckbox from "../../components/wrappers/AppCheckbox";
import AppTextInput from "../../components/wrappers/AppTextInput";
import { authSharedStyles } from "../../styles/auth/authSharedStyle";
import { loginscrnStyle } from "../../styles/auth/loginScreenStyle";
import { AuthStackParams, RootStackParams } from "../../types/navigationTypes";
import { useAuth } from "../../hooks/useAuth";
import { getAppVersionLabel } from "../../services/appVersion";

/**
 * There is no password-reset route yet, so the link says so instead of
 * silently doing nothing.
 * TODO point this at a reset screen once the backend has the endpoint.
 */
const RESET_UNAVAILABLE = 'Password reset is not available yet. Ask an administrator.'

// Server Connection lives on the root stack, above the sign-in screens
type LoginNavProp = CompositeNavigationProp<
    StackNavigationProp<AuthStackParams, 'Login'>,
    StackNavigationProp<RootStackParams>
>;

export default function LoginScreen() {
    const navigation = useNavigation<LoginNavProp>();
    const { login, submitting, error } = useAuth();
    // Ticked by default: a farmer checks their own plots on their own phone,
    // so being signed out on every app start is the wrong default here.
    // Unticking it still keeps the session in memory only, which is what the
    // label promises (see services/auth/session).
    const [rememberMe, setRememberMe] = useState(true)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [resetNotice, setResetNotice] = useState<string | null>(null)

    // An empty form can only come back as a generic server error, so the
    // button stays disabled until there is something to send.
    const canSubmit = Boolean(email.trim() && password) && !submitting

    function handleGoToSingupPress() {
        navigation.navigate("Signup")
    }

    // Signed out is exactly when the address can be wrong (the server moved and
    // the sign-in can't get through), and this used to be reachable only after
    // signing in.
    function handleServerConnectionPress() {
        navigation.navigate('ServerConnection')
    }

    function handleForgotPasswordPress() {
        setResetNotice(RESET_UNAVAILABLE)
    }

    async function handleLoginPress() {
        if (!canSubmit) return

        const ok = await login(email, password, rememberMe)
        if (ok) navigation.navigate('Home')
    }

    function handleBrowseFarmsPress() {
        navigation.navigate('GuestFarms')
    }

    return (
        <View
            style={authSharedStyles.rootView}
        >
            <ImageBackground
                source={require('../../assets/authAssets/Authbg.png')}
                style={authSharedStyles.background}
            >
                <View style={authSharedStyles.mainView}>
                    <View style={authSharedStyles.formView}>
                        <Text style={loginscrnStyle.header}
                        >Login</Text>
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

                        <View
                            style={loginscrnStyle.formsFooter}
                        >
                            <View>
                                <AppCheckbox
                                    status={rememberMe ? 'checked' : 'unchecked'}
                                    onPress={() => { setRememberMe(!rememberMe) }}
                                    label="Remember me"
                                    position="leading"
                                ></AppCheckbox>
                            </View>
                            <Text
                                onPress={() => handleForgotPasswordPress()}
                                style={loginscrnStyle.forgotPassword}
                            >Forgot Password?</Text>
                        </View>

                        {resetNotice && <Text style={loginscrnStyle.notice}>{resetNotice}</Text>}
                        {error && <Text style={authSharedStyles.errorText}>{error}</Text>}
                    </View>

                    <Button
                        onPress={() => { handleLoginPress() }}
                        disabled={!canSubmit}
                        loading={submitting}
                        style={[loginscrnStyle.loginButton, !canSubmit && loginscrnStyle.loginButtonDisabled]}
                        labelStyle={loginscrnStyle.loginButtonLabel}
                    >Login</Button>
                    <Text
                        style={[authSharedStyles.nonFormText, authSharedStyles.footer]}
                    >Don't have an Account?
                        <Text
                            onPress={() => handleGoToSingupPress()}
                            style={authSharedStyles.goToOtherText}
                        > Sign up</Text>
                    </Text>
                    <Text // TODO remove this later
                        onPress={handleServerConnectionPress}
                        style={[authSharedStyles.nonFormText, authSharedStyles.footer, loginscrnStyle.serverLink]}
                    >Server connection</Text>
                    <Text style={[authSharedStyles.nonFormText, authSharedStyles.footer, loginscrnStyle.versionText]}>
                        {getAppVersionLabel()}
                    </Text>
                    <Text
                        style={loginscrnStyle.guestLink}
                        onPress={handleBrowseFarmsPress}
                        accessibilityRole="button"
                    >Browse farms without an account</Text>
                </View>
            </ImageBackground>
        </View>
    )
}
