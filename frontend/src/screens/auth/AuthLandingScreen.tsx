import { StackNavigationProp } from "@react-navigation/stack";
import { Image, ImageBackground, View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import { Button, Text } from "react-native-paper";
import { landingscrnStyles } from "../../styles/authStyles";

type AuthLandingNavProp = StackNavigationProp<AuthStackParams, 'AuthLanding'>;

export default function AuthLandingScreen() {
    const navigation = useNavigation<AuthLandingNavProp>();
    return (
        <View style={landingscrnStyles.mainView}>
            <ImageBackground
                source={require('../../assets/authAssets/Landingbg.jpg')}
                style={landingscrnStyles.background}
            >
                <Image
                    style={landingscrnStyles.cffStyle}
                    source={require('../../assets/authAssets/Coffee Beans.png')}>
                </Image>
                <View style={landingscrnStyles.msgWrapper}>
                    <Text style={landingscrnStyles.wlcmMsg}>Welcome to <Text style={landingscrnStyles.beanchilling}>BeanChilling</Text></Text>
                    <Text style={landingscrnStyles.description}>Manage and monitor your coffee farms with ease.</Text>
                </View>
                <View style={landingscrnStyles.butWrapper}>
                    <Button
                        style={landingscrnStyles.loginBut}
                        labelStyle={landingscrnStyles.loginButLbl}
                        onPress={() => {
                            handleGotoLoginPress(navigation)
                        }}
                    >Login</Button>
                    <Button
                        style={landingscrnStyles.signupBut}
                        labelStyle={landingscrnStyles.signupButLbl}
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