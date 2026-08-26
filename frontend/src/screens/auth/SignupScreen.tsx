import { ImageBackground, View } from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import RoleDropDown from "../../components/auth/RoleDropDown";
import { useState } from "react";
import { Checkbox, TextInput, Text, Button } from "react-native-paper";
import AppTextInput from "../../components/forms/AppTextInput";
import { signupscrnStyle } from "../../styles/authStyles";

type SignupNavProp = StackNavigationProp<AuthStackParams, 'Signup'>

export default function SignupScreen() {

    const navigation = useNavigation<SignupNavProp>();
    const [agreeTermsCons, setAgreeTermsCons] = useState(false)
    const sampleRoles: { label: string, value: string }[] = [
        // TODO Might want to make this list controllable from the server
        { label: 'Farmer', value: 'Farmer' },
        { label: 'Roaster', value: 'Roaster' },
        { label: 'Both', value: 'Both' }
    ]

    return (
        <View style={signupscrnStyle.mainView}
        >
            <ImageBackground
                source={require('../../assets/authAssets/Authbg.png')}
                style={signupscrnStyle.background}
            >
                <View style={signupscrnStyle.formView}>
                    <Text style={signupscrnStyle.header}>Create an Account</Text>
                    <AppTextInput
                        placeholder="Email"
                    ></AppTextInput>
                    <AppTextInput
                        placeholder="Password"
                        isSensitive={true}
                    ></AppTextInput>
                    <AppTextInput
                        placeholder="Confirm Password"
                        isSensitive={true}
                    ></AppTextInput>
                    <RoleDropDown
                        roles={sampleRoles}
                    />

                    <View>
                        <Checkbox.Item
                            status={agreeTermsCons ? 'checked' : 'unchecked'}
                            onPress={() => { setAgreeTermsCons(!agreeTermsCons) }}
                            label="I agree to all Terms and Policies"
                            position="leading"
                            labelStyle={signupscrnStyle.nonFormText}
                        >
                        </Checkbox.Item>

                    </View>
                </View>

                <Text
                    style={signupscrnStyle.nonFormText}
                >Already have an account?
                    <Text
                        onPress={() => handleGoToLoginPress(navigation)}
                        style={signupscrnStyle.loginText}
                    >Log In</Text>
                </Text>

                <Button
                    style={signupscrnStyle.signupBut}
                    labelStyle={signupscrnStyle.signupButLbl}
                    onPress={() => { handleSignup(navigation) }}> Sign up</Button>
            </ImageBackground>
        </View >
    )
}

function handleGoToLoginPress(nav: SignupNavProp) {
    console.log("Going to login")
    nav.navigate("Login")
}

function handleSignup(nav: SignupNavProp) {
    // TODO add business logic here later on
    console.log("Signing up")
    nav.navigate('Home')
}