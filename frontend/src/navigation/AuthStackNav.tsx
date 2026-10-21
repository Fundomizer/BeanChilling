import { createStackNavigator } from "@react-navigation/stack";
import LoginScreen from "../screens/auth/LoginScreen";
import SignupScreen from "../screens/auth/SignupScreen";
import { AuthStackParams } from "../types/navigationTypes";

const Stack = createStackNavigator<AuthStackParams>();

export default function AuthStackNav() {
    return (
        <Stack.Navigator
            screenOptions={{
                header: () => null // Removes the header
            }}>
            {/* TODO fully remove this if the design for directly going to the login page is final
            <Stack.Screen name="AuthLanding" component={AuthLandingScreen}></Stack.Screen>
             */}
            <Stack.Screen name="Login" component={LoginScreen}></Stack.Screen>
            <Stack.Screen name="Signup" component={SignupScreen}></Stack.Screen>
        </Stack.Navigator>
    )
}
