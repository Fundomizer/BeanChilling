import { Button, Text, TextInput, View } from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import RoleDropDown from "../../components/auth/RoleDropDown";

type SignupNavProp = StackNavigationProp<AuthStackParams, 'Signup'>

export default function SignupScreen() {

    const navigation = useNavigation<SignupNavProp>();

    return (
        <View>
            <Text>Create an Account</Text>
            <TextInput placeholder="Email"></TextInput>
            <TextInput placeholder="Password"></TextInput>
            <TextInput placeholder="Confirm Password"></TextInput>
            <RoleDropDown></RoleDropDown>
            <Text>Already have an account?
                <Text
                    onPress={() => handleGoToLoginPress(navigation)}
                    style={{ // TODO change this from inline style to external later on
                        textDecorationLine: 'underline'
                    }}
                >Log In</Text>
            </Text>
            <Button title="Sign up"></Button>
        </View>
    )
}

function handleGoToLoginPress(nav: any) {
    console.log("Going to login")
    nav.navigate("Login")
}