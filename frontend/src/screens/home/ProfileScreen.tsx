import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import Avatar from '../../components/common/Avatar';
import ListRow from '../../components/common/ListRow';
import AsyncState from '../../components/common/AsyncState';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { signOutChecked } from '../../services/auth/signOutChecked';
import { ParamlessRoute, RootStackParams } from '../../types/navigationTypes';
import { COLORS } from '../../styles/theme';
import { profileScreenStyles } from '../../styles/profile/profileScreenStyle';

interface ProfileMenuItem {
    id: string;
    label: string;
    /** Second line under the label, where the design shows one. */
    detail?: string;
    icon: string;
}

/**
 * Destinations listed under the profile.
 *
 * App structure rather than backend data, so it lives here rather than behind a
 * service. My Farm and Partners are gone: farms have their own tab now.
 */
const MENU_ITEMS: ProfileMenuItem[] = [
    {
        id: 'edit-information',
        label: 'Edit Information',
        detail: 'Name, email, phone, address',
        icon: 'square-edit-outline',
    },
    { id: 'change-password', label: 'Change Password', icon: 'lock-outline' },
    { id: 'help-support', label: 'Help & Support', icon: 'help-circle-outline' },
];

type ProfileNavProp = StackNavigationProp<RootStackParams, 'Home'>;

const ROUTE_BY_ITEM: Partial<Record<string, ParamlessRoute>> = {
    'edit-information': 'EditInformation',
    'change-password': 'ChangePassword',
    'help-support': 'HelpSupport',
};

export default function ProfileScreen() {
    const navigation = useNavigation<ProfileNavProp>();
    const { data: user, loading, error, reload } = useCurrentUser();

    // Edit Information opens on top of this tab; show the saved details on return
    useRefreshOnFocus(reload);

    function handleSelect(id: string) {
        const route = ROUTE_BY_ITEM[id];
        if (route) navigation.navigate(route);
    }

    function handleLogout() {
        signOutChecked();
    }

    return (
        <View style={profileScreenStyles.root}>
            {/* A tab root: there is nothing on the stack to go back to */}
            <ScreenHeader title="Profile" left="none" align="left" />

            {/* Only the person's details come from the server. Settings, the menu and
                Logout stay usable when it is down -- Settings holds Server Connection,
                the way to point the app at a new server address. */}
            <ScrollView contentContainerStyle={profileScreenStyles.content}>
                <View style={profileScreenStyles.hero}>
                    {error && !user ? (
                        <View style={profileScreenStyles.heroError}>
                            <Text style={profileScreenStyles.role}>{error}</Text>
                            <Pressable onPress={reload} hitSlop={8} accessibilityRole="button">
                                <Text style={profileScreenStyles.heroRetry}>Try again</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <AsyncState loading={loading} hasData={Boolean(user)}>
                            <Avatar
                                uri={user?.avatarUrl}
                                size={116}
                                // The design shows the first letter of the name when
                                // there is no photo, not a generic silhouette.
                                initials={user?.name?.trim().charAt(0).toUpperCase()}
                                tone={COLORS.amber}
                            />

                            <Text style={profileScreenStyles.name}>{user?.name ?? ''}</Text>

                            <Text style={profileScreenStyles.role}>
                                {[user?.roleLabel, user?.location].filter(Boolean).join(' · ')}
                            </Text>
                        </AsyncState>
                    )}

                    <Pressable
                        onPress={() => navigation.navigate('Settings')}
                        style={profileScreenStyles.settingsButton}
                        accessibilityRole="button"
                        accessibilityLabel="Settings"
                    >
                        <MaterialDesignIcons
                            name={'cog-outline' as never}
                            size={20}
                            color={COLORS.onHeaderSurface}
                        />
                    </Pressable>
                </View>

                <View style={profileScreenStyles.menu}>
                    {MENU_ITEMS.map((item) => (
                        <ListRow
                            key={item.id}
                            title={item.label}
                            body={item.detail}
                            icon={item.icon}
                            iconColor={COLORS.accentGreen}
                            variant="plain"
                            trailing="chevron"
                            onPress={() => handleSelect(item.id)}
                        />
                    ))}

                    <Pressable
                        onPress={handleLogout}
                        style={profileScreenStyles.logoutRow}
                        accessibilityRole="button"
                    >
                        <View style={profileScreenStyles.logoutBadge}>
                            <MaterialDesignIcons
                                name={'logout' as never}
                                size={20}
                                color={COLORS.dangerInk}
                            />
                        </View>
                        <Text style={profileScreenStyles.logoutLabel}>Logout</Text>
                    </Pressable>
                </View>
            </ScrollView>
        </View>
    );
}
