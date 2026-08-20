import { StackNavigationProp } from "@react-navigation/stack";
import { Button, Text, View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";

type AuthLandingNavProp = StackNavigationProp<AuthStackParams, 'AuthLanding'>;

export default function AuthLandingScreen() {
    const navigation = useNavigation<AuthLandingNavProp>();
    return (
        <View>
            <Text>Welcome to BeanChilling</Text>
            <Text>Manage and monitor your coffee farms with ease.</Text>
            <Button title="Login" onPress={() => {
                console.log("Going to login")
                navigation.navigate('Login')
            }}></Button>
            <Button title="Signup" onPress={() => {
                console.log("Going to signup")
                navigation.navigate('Signup')
            }}></Button>
        </View >
    )
}

function handleLoginPress() {

}

function handleSignupPress() {

}