import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useState } from "react";
import { ImageBackground, View } from "react-native";
import { Button, Text } from "react-native-paper";
import AppCheckbox from "../../components/wrappers/AppCheckbox";
import AppTextInput from "../../components/wrappers/AppTextInput";
import { authSharedStyles } from "../../styles/auth/authSharedStyle";
import { loginscrnStyle } from "../../styles/auth/loginScreenStyle";
import { AuthStackParams } from "../../types/navigationTypes";
import { useAuth } from "../../hooks/useAuth";

type LoginNavProp = StackNavigationProp<AuthStackParams, 'Login'>;

export default function LoginScreen() {
    const navigation = useNavigation<LoginNavProp>();
    const { login, submitting, error } = useAuth();
    const [rememberMe, setRememberMe] = useState(false)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    function handleGoToSingupPress() {
        navigation.navigate("Signup")
    }

    async function handleLoginPress() {
        const ok = await login(email, password, rememberMe)
        if (ok) navigation.navigate('Home')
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
                            <Text style={loginscrnStyle.forgotPassword}>Forgot Password?</Text>
                        </View>

                        {error && <Text style={authSharedStyles.errorText}>{error}</Text>}
                    </View>

                    <Button
                        onPress={() => { handleLoginPress() }}
                        disabled={submitting}
                        loading={submitting}
                        style={loginscrnStyle.loginButton}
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
                </View>
            </ImageBackground>
        </View>
    )
}
