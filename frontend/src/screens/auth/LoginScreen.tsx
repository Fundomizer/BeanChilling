import { StackNavigationProp } from "@react-navigation/stack";
import { Button, Text, TextInput, View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";

type LoginNavProp = StackNavigationProp<AuthStackParams, 'Login'>;

export default function LoginScreen() {
    const navigation = useNavigation<LoginNavProp>();
    return (
        <View>
            <Text>Login</Text>
            <TextInput placeholder="Email"></TextInput>
            <TextInput placeholder="Password"></TextInput>
            <Button title="Login"></Button>
            <Text>Forgot Password?</Text>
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

function handleGoToSingupPress(nav: any) {
    console.log("Going to sign up")
    nav.navigate("Signup")
}