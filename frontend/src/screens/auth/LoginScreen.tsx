import { StackNavigationProp } from "@react-navigation/stack";
import { ImageBackground, View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import { Checkbox, TextInput, Text, Button } from "react-native-paper";
import { useState } from "react";
import AppTextInput from "../../components/forms/AppTextInput";
import { loginscrnStyle } from "../../styles/authStyles";

type LoginNavProp = StackNavigationProp<AuthStackParams, 'Login'>;

export default function LoginScreen() {
    const navigation = useNavigation<LoginNavProp>();

    const [rememberMe, setRememberMe] = useState(false)
    return (
        <View
            style={loginscrnStyle.mainView}
        >
            <ImageBackground
                source={require('../../assets/authAssets/Authbg.png')}
                style={loginscrnStyle.background}
            >
                <View style={loginscrnStyle.formView}>
                    <Text style={loginscrnStyle.header}
                    >Login</Text>
                    <AppTextInput placeholder="Email"></AppTextInput>
                    <AppTextInput placeholder="Password"></AppTextInput>
                </View>
                <View
                    style={loginscrnStyle.s}
                >
                    <View>
                        <Checkbox.Item
                            status={rememberMe ? 'checked' : 'unchecked'}
                            onPress={() => { setRememberMe(!rememberMe) }}
                            label="Remember me"
                            position="leading"
                        ></Checkbox.Item>
                    </View>
                    <Text>Forgot Password? <Text>Click here</Text></Text>
                </View>
                <Button
                    onPress={() => { handleLoginPress(navigation) }}
                    style={loginscrnStyle.loginBut}
                    labelStyle={loginscrnStyle.loginLbl}
                >Login</Button>
                <Text
                    style={loginscrnStyle.nonFormText}
                >Don't have an Account?
                    <Text
                        onPress={() => handleGoToSingupPress(navigation)}
                        style={loginscrnStyle.loginText}
                    > Sign up</Text>
                </Text>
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