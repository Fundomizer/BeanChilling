import { ImageBackground, View } from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";

import { useState } from "react";
import { Checkbox, Text, Button } from "react-native-paper";
import AppTextInput from "../../components/wrappers/AppTextInput";
import { signupscrnStyle } from "../../styles/auth/signupScreenStyle";
import { authSharedStyles } from "../../styles/auth/authSharedStyle";
import AppCheckbox from "../../components/wrappers/AppCheckbox";
import AppDropdown from "../../components/wrappers/AppDropdown";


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
                        ></AppTextInput>
                        <AppTextInput
                            placeholder="Password"
                            isSensitive={true}
                        ></AppTextInput>
                        <AppTextInput
                            placeholder="Confirm Password"
                            isSensitive={true}
                        ></AppTextInput>
                        <AppDropdown
                            // These first 4 fields are needed
                            labelField='label'
                            valueField='value'
                            data={sampleRoles}
                            onChange={() => console.log('Role has been picked')}
                            placeholder='Choose Role'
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
                        onPress={() => { handleSignup(navigation) }}> Sign up
                    </Button>

                    <Text
                        style={[authSharedStyles.nonFormText, authSharedStyles.footer]}
                    >Already have an account?
                        <Text
                            onPress={() => handleGoToLoginPress(navigation)}
                            style={authSharedStyles.goToOtherText}
                        >Log In</Text>
                    </Text>
                </View>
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