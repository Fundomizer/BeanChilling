import { StackNavigationProp } from "@react-navigation/stack";
import { View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import { Button, Text } from "react-native-paper";

type AuthLandingNavProp = StackNavigationProp<AuthStackParams, 'AuthLanding'>;

export default function AuthLandingScreen() {
    const navigation = useNavigation<AuthLandingNavProp>();
    return (
        <View>
            <Text>Welcome to BeanChilling</Text>
            <Text>Manage and monitor your coffee farms with ease.</Text>
            <Button onPress={() => {
                handleGotoLoginPress(navigation)
            }}>Login</Button>
            <Button onPress={() => {
                handleGotoSignupPress(navigation)
            }}>Signup</Button>
        </View >
    )
}

function handleGotoLoginPress(nav: AuthLandingNavProp) {
    console.log("Going to login")
    nav.navigate('Login')
}

function handleGotoSignupPress(nav: AuthLandingNavProp) {
    console.log("Going to signup")
    nav.navigate('Signup')
}