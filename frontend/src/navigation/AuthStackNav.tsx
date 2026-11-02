import { createStackNavigator } from "@react-navigation/stack";
import { stackMotion } from './motion';
import { useReducedMotion } from '../hooks/useReducedMotion';
import LoginScreen from "../screens/auth/LoginScreen";
import SignupScreen from "../screens/auth/SignupScreen";
import { AuthStackParams } from "../types/navigationTypes";

const Stack = createStackNavigator<AuthStackParams>();

export default function AuthStackNav() {
    const reducedMotion = useReducedMotion()
    return (
        <Stack.Navigator
            screenOptions={({ route }) => ({
                header: () => null, // Removes the header
                ...stackMotion(route.name, reducedMotion),
            })}>
            <Stack.Screen name="Login" component={LoginScreen}></Stack.Screen>
            <Stack.Screen name="Signup" component={SignupScreen}></Stack.Screen>
        </Stack.Navigator>
    )
}
