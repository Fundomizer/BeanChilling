import { CompositeNavigationProp, useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { ComponentRef, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import ActionButton from "../../components/common/ActionButton";
import ActionBar from "../../components/common/ActionBar";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { useKeyboardOverlap } from "../../hooks/useKeyboardOverlap";
import AppCheckbox from "../../components/wrappers/AppCheckbox";
import AppTextInput from "../../components/wrappers/AppTextInput";
import AuthCornerArt from "../../components/forms/AuthCornerArt";
import { authStyles } from "../../styles/auth/authSharedStyle";
import { COLORS } from "../../styles/theme";
import { AuthStackParams, RootStackParams } from "../../types/navigationTypes";
import { useAuth } from "../../hooks/useAuth";
import { openOwnerHome } from "../../navigation/openOwnerHome";
import { getAppVersionLabel } from "../../services/appVersion";


// Server Connection lives on the root stack, above the sign-in screens
type LoginNavProp = CompositeNavigationProp<
    StackNavigationProp<AuthStackParams, 'Login'>,
    StackNavigationProp<RootStackParams>
>;

export default function LoginScreen() {
    const navigation = useNavigation<LoginNavProp>();
    // Keeps the fixed guest button clear of the phone's navigation bar
    const safeSpace = useBottomSafeSpace();
    // The keyboard can be drawn over the bottom of the screen (edge to edge):
    // pad past it so the password field and Sign in stay visible
    const rootRef = useRef<ComponentRef<typeof View>>(null);
    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
    const keyboard = useKeyboardOverlap(rootRef, scrollRef);
    const bottomSpace = keyboard ? 0 : safeSpace;
    const { login, submitting, error } = useAuth();
    // Ticked by default: a farmer checks their own plots on their own phone,
    // so being signed out on every app start is the wrong default here.
    // Unticking it still keeps the session in memory only, which is what the
    // label promises (see services/auth/session).
    const [rememberMe, setRememberMe] = useState(true)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    // An empty form can only come back as a generic server error, so the
    // button stays disabled until there is something to send.
    const canSubmit = Boolean(email.trim() && password) && !submitting

    function handleGoToSingupPress() {
        navigation.navigate("Signup")
    }

    // Signed out is exactly when the address can be wrong (the server moved and
    // the sign-in can't get through), and this used to be reachable only after
    // signing in.
    function handleServerConnectionPress() {
        navigation.navigate('ServerConnection')
    }


    async function handleLoginPress() {
        if (!canSubmit) return

        const ok = await login(email, password, rememberMe)
        if (ok) openOwnerHome(navigation)
    }

    function handleBrowseFarmsPress() {
        navigation.navigate('GuestFarms')
    }

    return (
        <View ref={rootRef} style={[authStyles.screen, keyboard ? { paddingBottom: keyboard } : null]}>
            <AuthCornerArt />
            <ScrollView ref={scrollRef} contentContainerStyle={authStyles.content} keyboardShouldPersistTaps="handled">
            <Text style={authStyles.title}>Farm owner sign in</Text>

            {/* One group: the fields, what goes wrong with them, and the button
                that submits them sit together, the way every sign-in form does */}
            <View style={authStyles.signInGroup}>
                <View style={authStyles.fields}>
                    <AppTextInput
                        label="Email"
                        maxLength={255}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        leftIcon={require('../../assets/icons/mailIcon.png')}
                        style={error ? authStyles.inputInvalid : undefined}
                    />
                    <AppTextInput
                        label="Password"
                        maxLength={128}
                        isSensitive={true}
                        onChangeText={setPassword}
                        leftIcon={require('../../assets/icons/lockIcon.png')}
                        style={error ? authStyles.inputInvalid : undefined}
                    />
                    {error && (
                        <View style={authStyles.errorRow}>
                            <MaterialDesignIcons name="alert-circle-outline" size={20} color={COLORS.dangerInk} />
                            <Text style={authStyles.errorText}>{error}</Text>
                        </View>
                    )}
                </View>

                <View style={authStyles.rememberRow}>
                    <AppCheckbox
                        status={rememberMe ? 'checked' : 'unchecked'}
                        onPress={() => { setRememberMe(!rememberMe) }}
                        label="Remember me"
                        position="leading"
                    />
                </View>

                <ActionButton
                    label="Sign in"
                    tone="brand"
                    shape="pill"
                    height={56}
                    onPress={handleLoginPress}
                    disabled={!canSubmit}
                    loading={submitting}
                />

                {/* The whole line is the link, 48dp tall: the word alone was a
                    53x20dp target (QA 2026-11-09, U5). */}
                <Pressable onPress={handleGoToSingupPress} style={authStyles.switchRow} accessibilityRole="link" accessibilityLabel="Sign up">
                    <Text style={authStyles.switchLine}>
                        {"Don't have an account?  "}
                        <Text style={authStyles.switchLink}>Sign up</Text>
                    </Text>
                </Pressable>
            </View>

            <View style={authStyles.footerGroup}>
                <Text style={authStyles.version}>{getAppVersionLabel()}</Text>
                <Text onPress={handleServerConnectionPress} style={authStyles.serverLink}>Server connection</Text>
            </View>
            </ScrollView>

            {/* The other way in, kept apart at the bottom: looking around without
                an account is not part of signing in */}
            <ActionBar bottomSpace={bottomSpace} style={authStyles.actionBar}>
                <ActionButton
                    label="Browse farms without an account"
                    tone="brandOutline"
                    shape="pill"
                    height={56}
                    onPress={handleBrowseFarmsPress}
                />
            </ActionBar>
        </View>
    )
}
