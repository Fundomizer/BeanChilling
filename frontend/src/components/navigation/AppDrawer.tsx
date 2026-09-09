import { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerItem, DrawerUser } from '../../types/DrawerTypes';
import { COLORS } from '../../styles/theme';
import { appDrawerStyles, DRAWER_WIDTH_RATIO } from '../../styles/navigation/appDrawerStyle';

interface AppDrawerProps {
    visible: boolean;
    onClose: () => void;
    /** Null while loading, or if the request failed. */
    user: DrawerUser | null;
    items: DrawerItem[];
    onSelect: (item: DrawerItem) => void;
    onLogout: () => void;
}

/**
 * Slide-in navigation drawer.
 *
 * Built on Modal and Animated rather than a drawer library, so no native
 * dependency is added. The designs show no scrim and no swipe gesture - the
 * drawer opens from the header's menu button - so the area beside the panel is
 * transparent but tappable to dismiss.
 */
export default function AppDrawer({ visible, onClose, user, items, onSelect, onLogout }: AppDrawerProps) {
    const insets = useSafeAreaInsets()
    const { width } = useWindowDimensions()
    const panelWidth = Math.round(width * DRAWER_WIDTH_RATIO)

    // Animates 0 (closed) to 1 (open) rather than a pixel offset, so the slide
    // stays correct if the panel width changes - on rotation, for instance.
    const progress = useRef(new Animated.Value(0)).current
    // Kept mounted through the closing animation; Modal would otherwise drop the
    // panel the instant `visible` goes false and the slide-out would never play.
    const [mounted, setMounted] = useState(visible)

    const translateX = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [-panelWidth, 0],
    })

    useEffect(() => {
        if (visible) {
            setMounted(true)
            Animated.timing(progress, {
                toValue: 1,
                duration: 220,
                useNativeDriver: true,
            }).start()
            return
        }

        Animated.timing(progress, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true,
        }).start(({ finished }) => {
            if (finished) setMounted(false)
        })
    }, [visible, progress])

    return (
        <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
            <View style={appDrawerStyles.root}>
                {/* Tapping beside the panel closes it. No dimming, per the designs. */}
                <Animated.View
                    style={[
                        appDrawerStyles.panel,
                        { width: panelWidth, paddingTop: insets.top, transform: [{ translateX }] },
                    ]}
                >
                    <Pressable
                        onPress={onClose}
                        hitSlop={12}
                        style={appDrawerStyles.close}
                        accessibilityRole="button"
                        accessibilityLabel="Close menu"
                    >
                        <MaterialDesignIcons name={'close' as never} size={25} color={COLORS.drawerClose} />
                    </Pressable>

                    <View style={appDrawerStyles.identity}>
                        {user?.avatarUrl ? (
                            <Image source={{ uri: user.avatarUrl }} style={appDrawerStyles.avatar} />
                        ) : (
                            <MaterialDesignIcons
                                name={'account-circle' as never}
                                size={58}
                                color={COLORS.brandText}
                            />
                        )}
                        <View style={appDrawerStyles.identityText}>
                            <Text style={appDrawerStyles.name} numberOfLines={1}>
                                {user?.name ?? ''}
                            </Text>
                            <Text style={appDrawerStyles.role} numberOfLines={1}>
                                {user?.roleLabel ?? ''}
                            </Text>
                        </View>
                    </View>

                    <ScrollView style={appDrawerStyles.items} showsVerticalScrollIndicator={false}>
                        {items.map(item => (
                            <Pressable
                                key={item.id}
                                onPress={() => onSelect(item)}
                                style={appDrawerStyles.row}
                                accessibilityRole="button"
                            >
                                <MaterialDesignIcons
                                    name={item.iconName as never}
                                    size={24}
                                    color={COLORS.drawerItem}
                                />
                                <Text style={appDrawerStyles.rowLabel}>{item.label}</Text>
                            </Pressable>
                        ))}
                    </ScrollView>

                    <Pressable
                        onPress={onLogout}
                        style={[appDrawerStyles.row, appDrawerStyles.logout, { paddingBottom: insets.bottom + 16 }]}
                        accessibilityRole="button"
                    >
                        <MaterialDesignIcons name={'logout' as never} size={24} color={COLORS.drawerLogout} />
                        <Text style={[appDrawerStyles.rowLabel, appDrawerStyles.logoutLabel]}>Logout</Text>
                    </Pressable>
                </Animated.View>

                <Pressable style={appDrawerStyles.rest} onPress={onClose} accessibilityLabel="Close menu" />
            </View>
        </Modal>
    )
}
