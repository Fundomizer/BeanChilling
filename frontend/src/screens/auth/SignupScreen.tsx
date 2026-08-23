import { View } from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import RoleDropDown from "../../components/auth/RoleDropDown";
import { useState } from "react";
import { Checkbox, TextInput, Text, Button } from "react-native-paper";

type SignupNavProp = StackNavigationProp<AuthStackParams, 'Signup'>

export default function SignupScreen() {

    const navigation = useNavigation<SignupNavProp>();
    const [agreeTermsCons, setAgreeTermsCons] = useState(false)
    const sampleRoles: { label: string, value: string }[] = [ // Might want to make this list controllable from the server
        { label: 'Farmer', value: 'Farmer' },
        { label: 'Roaster', value: 'Roaster' },
        { label: 'Both', value: 'Both' }
    ]

    return (
        <View>
            <Text>Create an Account</Text>
            <TextInput placeholder="Email"></TextInput>
            <TextInput placeholder="Password"></TextInput>
            <TextInput placeholder="Confirm Password"></TextInput>

            <View>
                <RoleDropDown roles={sampleRoles} ></RoleDropDown>
            </View>

            <View>
                <Checkbox
                    status={agreeTermsCons ? 'checked' : 'unchecked'}
                    onPress={() => { setAgreeTermsCons(!agreeTermsCons) }}
                ></Checkbox>
                <Text>I agree to all Terms and Policies</Text>
            </View>

            <Text>Already have an account?
                <Text
                    onPress={() => handleGoToLoginPress(navigation)}
                    style={{ // TODO change this from inline style to external later on
                        textDecorationLine: 'underline'
                    }}
                >Log In</Text>
            </Text>

            <Button onPress={() => { handleSignup(navigation) }}>Sign up</Button>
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