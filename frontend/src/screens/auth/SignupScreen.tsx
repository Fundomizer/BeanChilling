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
import { signup } from "../../services/auth/signup";


type SignupNavProp = StackNavigationProp<AuthStackParams, 'Signup'>

export default function SignupScreen() {

    const navigation = useNavigation<SignupNavProp>();
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [agreeTermsCons, setAgreeTermsCons] = useState(false)
    const sampleRoles: { label: string, value: string }[] = [
        // TODO Might want to make this list controllable from the server
        { label: 'Farmer', value: 'Farmer' },
        { label: 'Roaster', value: 'Roaster' },
        { label: 'Both', value: 'Both' }
    ]

    function handleGoToLoginPress() {
        console.log("Going to login")
        navigation.navigate("Login")
    }

    function handleSignupPress() {
        // TODO add business logic here later on
        console.log("Signing up")

        signup(email, password, confirmPassword)

        navigation.navigate('Home')
    }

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
                            placeholder="Email"
                            onChangeText={setEmail}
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
                            data={sampleRoles}
                            onChange={() => console.log('Role has been picked')}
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
                    </View>

                    <Button
                        style={signupscrnStyle.signupButton}
                        labelStyle={signupscrnStyle.signupButtonLabel}
                        onPress={() => { handleSignupPress() }}> Sign up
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

