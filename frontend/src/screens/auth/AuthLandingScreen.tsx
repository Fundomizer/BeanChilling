import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Image, ImageBackground, View } from "react-native";
import { Button, Text } from "react-native-paper";
import { landingscrnStyles } from "../../styles/auth/authLandingScreenStyle";
import { authSharedStyles } from "../../styles/auth/authSharedStyle";
import { AuthStackParams, RootStackParams } from "../../types/navigationTypes";

type AuthLandingNavProp = StackNavigationProp<AuthStackParams & RootStackParams, 'AuthLanding'>;

export default function AuthLandingScreen() {
    const navigation = useNavigation<AuthLandingNavProp>();

    function handleLoginPress() {
        console.log("Going to login")
        navigation.navigate('Login')
    }

    function handleSignupPress() {
        console.log("Going to signup")
        navigation.navigate('Signup')
    }

    // No account needed to look around: the farm list, maps and trees, read-only
    function handleBrowseFarmsPress() {
        navigation.navigate('GuestFarms')
    }

    return (
        <View style={authSharedStyles.rootView}>
            <ImageBackground
                source={require('../../assets/authAssets/Landingbg.jpg')}
                style={authSharedStyles.background}
            >
                <Image
                    style={landingscrnStyles.coffeeWrapper}
                    source={require('../../assets/authAssets/Coffee Beans.png')}>
                </Image>
                <View style={landingscrnStyles.messageWrapper}>
                    <Text style={landingscrnStyles.welcomeMsg}>Welcome to <Text style={landingscrnStyles.beanchilling}>BeanChilling</Text></Text>
                    <Text style={landingscrnStyles.description}>Manage and monitor your coffee farms with ease.</Text>
                </View>
                <View style={landingscrnStyles.butWrapper}>
                    <Button
                        style={landingscrnStyles.loginButton}
                        labelStyle={landingscrnStyles.loginButtonLabel}
                        onPress={handleLoginPress}
                    >Login</Button>
                    <Button
                        style={landingscrnStyles.signupButton}
                        labelStyle={landingscrnStyles.signupButtonLabel}
                        onPress={handleSignupPress}>Signup</Button>
                    <Text
                        style={landingscrnStyles.guestLink}
                        onPress={handleBrowseFarmsPress}
                        accessibilityRole="button"
                    >Browse farms without an account</Text>
                </View>
            </ImageBackground>
        </View >
    )
}

