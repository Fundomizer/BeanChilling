import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Image, ImageBackground, View } from "react-native";
import { Button, Text } from "react-native-paper";
import { landingscrnStyles } from "../../styles/auth/authLandingScreenStyle";
import { authSharedStyles } from "../../styles/auth/authSharedStyle";
import { AuthStackParams } from "../../types/navigationTypes";

type AuthLandingNavProp = StackNavigationProp<AuthStackParams, 'AuthLanding'>;

export default function AuthLandingScreen() {
    const navigation = useNavigation<AuthLandingNavProp>();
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
                        onPress={() => {
                            handleGotoLoginPress(navigation)
                        }}
                    >Login</Button>
                    <Button
                        style={landingscrnStyles.signupButton}
                        labelStyle={landingscrnStyles.signupButtonLabel}
                        onPress={() => {
                            handleGotoSignupPress(navigation)
                        }}>Signup</Button>
                </View>
            </ImageBackground>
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