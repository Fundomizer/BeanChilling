import { StackNavigationProp } from "@react-navigation/stack";
import { ImageBackground, View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import { Checkbox, TextInput, Text, Button } from "react-native-paper";
import { useState } from "react";
import AppTextInput from "../../components/wrappers/AppTextInput";
import { loginscrnStyle } from "../../styles/auth/loginScreenStyle";
import { authSharedStyles } from "../../styles/auth/authSharedStyle";
import AppCheckbox from "../../components/wrappers/AppCheckbox";

type LoginNavProp = StackNavigationProp<AuthStackParams, 'Login'>;

export default function LoginScreen() {
    const navigation = useNavigation<LoginNavProp>();

    const [rememberMe, setRememberMe] = useState(false)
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
                        <AppTextInput placeholder="Email"></AppTextInput>
                        <AppTextInput placeholder="Password" isSensitive={true}></AppTextInput>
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
                            <Text>Forgot Password?</Text>
                        </View>
                    </View>

                    <Button
                        onPress={() => { handleLoginPress(navigation) }}
                        style={loginscrnStyle.loginButton}
                        labelStyle={loginscrnStyle.loginButtonLabel}
                    >Login</Button>
                    <Text
                        style={[authSharedStyles.nonFormText, authSharedStyles.footer]}
                    >Don't have an Account?
                        <Text
                            onPress={() => handleGoToSingupPress(navigation)}
                            style={authSharedStyles.goToOtherText}
                        > Sign up</Text>
                    </Text>
                </View>
            </ImageBackground>
        </View>
    )
}

function handleGoToSingupPress(nav: LoginNavProp) {
    console.log("Going to sign up")
    nav.navigate("Signup")
}

function handleLoginPress(nav: LoginNavProp) {
    // TODO add business logic here later on
    console.log("Logging in")
    nav.navigate('Home')
}