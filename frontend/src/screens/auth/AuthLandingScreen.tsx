import { StackNavigationProp } from "@react-navigation/stack";
import { Image, ImageBackground, View } from "react-native";
import { AuthStackParams } from "../../types/navigationTypes";
import { useNavigation } from "@react-navigation/native";
import { Button, Text } from "react-native-paper";
import { landingpgStyles } from "../../styles/authStyles";

type AuthLandingNavProp = StackNavigationProp<AuthStackParams, 'AuthLanding'>;

export default function AuthLandingScreen() {
    const navigation = useNavigation<AuthLandingNavProp>();
    return (
        <View style={landingpgStyles.mainView}>
            <ImageBackground
                source={require('../../assets/authAssets/Landingbg.jpg')}
                style={landingpgStyles.background}
            >
                <Image
                    style={landingpgStyles.cffStyle}
                    source={require('../../assets/authAssets/Coffee Beans.png')}>
                </Image>
                <View style={landingpgStyles.msgWrapper}>
                    <Text style={landingpgStyles.wlcmMsg}>Welcome to <Text style={landingpgStyles.beanchilling}>BeanChilling</Text></Text>
                    <Text style={landingpgStyles.description}>Manage and monitor your coffee farms with ease.</Text>
                </View>
                <View style={landingpgStyles.butWrapper}>
                    <Button
                        style={landingpgStyles.loginBut}
                        labelStyle={landingpgStyles.loginButLbl}
                        onPress={() => {
                            handleGotoLoginPress(navigation)
                        }}
                    >Login</Button>
                    <Button
                        style={landingpgStyles.signupBut}
                        labelStyle={landingpgStyles.signupButLbl}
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