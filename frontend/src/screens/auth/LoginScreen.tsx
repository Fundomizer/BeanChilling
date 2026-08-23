import { StackNavigationProp } from "@react-navigation/stack";
import { View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import { Checkbox, TextInput, Text, Button } from "react-native-paper";
import { useState } from "react";

type LoginNavProp = StackNavigationProp<AuthStackParams, 'Login'>;

export default function LoginScreen() {
    const navigation = useNavigation<LoginNavProp>();

    const [rememberMe, setRememberMe] = useState(false)
    return (
        <View>
            <Text>Login</Text>
            <TextInput placeholder="Email"></TextInput>
            <TextInput placeholder="Password"></TextInput>
            <View>
                <View>
                    <Checkbox
                        status={rememberMe ? 'checked' : 'unchecked'}
                        onPress={() => { setRememberMe(!rememberMe) }}
                    ></Checkbox>
                    <Text>Remember me</Text>
                </View>
                <Text>Forgot Password?</Text>
            </View>
            <Button onPress={() => { handleLoginPress(navigation) }}>Login</Button>
            <Text>Don't have an Account?
                <Text
                    onPress={() => handleGoToSingupPress(navigation)}
                    style={{ // TODO change this from inline style to external later on
                        textDecorationLine: 'underline'
                    }}
                >Sign up</Text>
            </Text>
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