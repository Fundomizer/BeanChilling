import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import Avatar from '../../components/common/Avatar';
import AsyncState from '../../components/common/AsyncState';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { signOutChecked } from '../../services/auth/signOutChecked';
import { ParamlessRoute, RootStackParams } from '../../types/navigationTypes';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS } from '../../styles/theme';
import { profileScreenStyles as styles } from '../../styles/profile/profileScreenStyle';

interface ProfileMenuItem {
    label: string;
    /** Second line under the label, where the design shows one. */
    detail?: string;
    icon: string;
    route: ParamlessRoute;
}

/**
 * The rows under the profile (Figma "Profile"). App structure rather than
 * backend data, so it lives here. Activity log moved here from the old drawer.
 */
const MENU_ITEMS: ProfileMenuItem[] = [
    { label: 'Edit information', detail: 'Name, email, phone', icon: 'square-edit-outline', route: 'EditInformation' },
    { label: 'Inquiries', detail: 'Messages from roasters', icon: 'email-outline', route: 'Inquiries' },
    { label: 'Change password', icon: 'lock-outline', route: 'ChangePassword' },
    { label: 'Settings', icon: 'cog-outline', route: 'Settings' },
    { label: 'Activity log', icon: 'history', route: 'ActivityLogs' },
];

type ProfileNavProp = StackNavigationProp<RootStackParams, 'Home'>;

export default function ProfileScreen() {
    const navigation = useNavigation<ProfileNavProp>();
    const { data: user, loading, error, reload } = useCurrentUser();

    // Edit information opens on top of this tab; show the saved details on return
    useRefreshOnFocus(reload);

    return (
        <View style={roasterStyles.screen}>
            {/* A tab root: there is nothing on the stack to go back to */}
            <ScreenHeader title="Profile" left="none" variant="appBar" />

            {/* Only the person's details come from the server. Settings, the menu and
                Sign out stay usable when it is down -- Settings holds Server connection,
                the way to point the app at a new server address. */}
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.hero}>
                    {error && !user ? (
                        <View style={styles.heroError}>
                            <Text style={roasterStyles.bodySecondary}>{error}</Text>
                            <Pressable onPress={reload} hitSlop={8} accessibilityRole="button">
                                <Text style={styles.heroRetry}>Try again</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <AsyncState loading={loading} hasData={Boolean(user)} placeholder="spinner">
                            <Avatar
                                uri={user?.avatarUrl}
                                size={96}
                                // The first letter of the name when there is no photo
                                initials={user?.name?.trim().charAt(0).toUpperCase()}
                                tone={COLORS.rdPrimary}
                            />
                            <Text style={styles.name}>{user?.name ?? ''}</Text>
                            <Text style={roasterStyles.bodySecondary}>{user?.roleLabel ?? ''}</Text>
                        </AsyncState>
                    )}
                </View>

                <View style={[roasterStyles.card, styles.menu]}>
                    {MENU_ITEMS.map((item, index) => (
                        <Pressable
                            key={item.route}
                            onPress={() => navigation.navigate(item.route)}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.row, index > 0 && roasterStyles.factRowRule, pressed && styles.pressed]}
                        >
                            <MaterialDesignIcons name={item.icon as never} size={24} color={COLORS.rdPrimary} />
                            <View style={styles.rowText}>
                                <Text style={roasterStyles.titleSmall}>{item.label}</Text>
                                {item.detail && <Text style={roasterStyles.bodySecondary}>{item.detail}</Text>}
                            </View>
                            <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />
                        </Pressable>
                    ))}

                    <Pressable
                        onPress={signOutChecked}
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.row, roasterStyles.factRowRule, pressed && styles.pressed]}
                    >
                        <MaterialDesignIcons name="logout" size={24} color={COLORS.rdPrimary} />
                        <View style={styles.rowText}>
                            <Text style={roasterStyles.titleSmall}>Sign out</Text>
                        </View>
                    </Pressable>
                </View>
            </ScrollView>
        </View>
    );
}
