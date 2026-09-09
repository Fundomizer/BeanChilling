import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import Avatar from '../../components/common/Avatar';
import ListRow from '../../components/common/ListRow';
import AsyncState from '../../components/common/AsyncState';
import { useDrawer } from '../../components/navigation/DrawerProvider';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { RootStackParams } from '../../types/navigationTypes';
import { COLORS } from '../../styles/theme';
import { profileScreenStyles } from '../../styles/profile/profileScreenStyle';

interface ProfileMenuItem {
    id: string;
    label: string;
    icon: string;
}

/**
 * Destinations listed on the profile card.
 *
 * App structure rather than backend data, matching Figma frame 504:381.
 */
const MENU_ITEMS: ProfileMenuItem[] = [
    { id: 'edit-information', label: 'Edit Information', icon: 'account' },
    { id: 'my-farm', label: 'My Farm', icon: 'sprout' },
    { id: 'messages', label: 'Messages', icon: 'message-text' },
    { id: 'partners', label: 'Partners', icon: 'account-multiple' },
    { id: 'change-password', label: 'Change Password', icon: 'lock' },
    { id: 'help-support', label: 'Help & Support', icon: 'help-circle-outline' },
];

type ProfileNavProp = StackNavigationProp<RootStackParams, 'Home'>;

export default function ProfileScreen() {
    const navigation = useNavigation<ProfileNavProp>();
    const { open } = useDrawer();
    const { data: user, loading, error, reload } = useCurrentUser();

    /** Destinations without a screen yet simply do nothing. */
    const ROUTE_BY_ITEM: Partial<Record<string, keyof RootStackParams>> = {
        'edit-information': 'EditInformation',
    };

    function handleSelect(id: string) {
        const route = ROUTE_BY_ITEM[id];
        if (route) navigation.navigate(route);
    }

    function handleLogout() {
        // TODO clear the session and return to the auth stack
    }

    return (
        <View style={profileScreenStyles.root}>
            <ScreenHeader
                title="My Profile"
                left="menu"
                onLeftPress={open}
                right={
                    <Pressable
                        onPress={() => navigation.navigate('Settings')}
                        hitSlop={12}
                        accessibilityRole="button"
                        accessibilityLabel="Settings"
                    >
                        <MaterialDesignIcons name={'cog' as never} size={24} color={COLORS.brandText} />
                    </Pressable>
                }
            />

            <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(user)}>
                <ScrollView contentContainerStyle={profileScreenStyles.content}>
                    <View style={profileScreenStyles.identity}>
                        <Avatar uri={user?.avatarUrl} size={120} editable />
                        <Text style={profileScreenStyles.name}>{user?.name ?? ''}</Text>
                        <Text style={profileScreenStyles.role}>{user?.roleLabel ?? ''}</Text>
                    </View>

                    <View style={profileScreenStyles.card}>
                        {MENU_ITEMS.map((item) => (
                            <ListRow
                                key={item.id}
                                title={item.label}
                                icon={item.icon}
                                variant="plain"
                                trailing="chevron"
                                onPress={() => handleSelect(item.id)}
                            />
                        ))}
                    </View>

                    <Pressable
                        onPress={handleLogout}
                        style={profileScreenStyles.logout}
                        accessibilityRole="button"
                    >
                        <MaterialDesignIcons name={'logout' as never} size={20} color={COLORS.menuLabel} />
                        <Text style={profileScreenStyles.logoutLabel}>Logout</Text>
                    </Pressable>
                </ScrollView>
            </AsyncState>
        </View>
    );
}
