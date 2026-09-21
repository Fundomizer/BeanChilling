import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ParamlessRoute, RootStackParams } from '../../types/navigationTypes';
import { UserType } from '../../types/DashboardTypes';
import { DrawerItem } from '../../types/DrawerTypes';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { clearPersistedSession, clearSession } from '../../services/auth/session';
import AppDrawer from './AppDrawer';

/**
 * Menu items per role.
 *
 * These are app structure rather than backend data, but which set appears
 * depends on the signed-in user - the designs give the farmer, roaster and
 * system admin drawers different destinations.
 */
const ITEMS_BY_ROLE: Record<UserType, DrawerItem[]> = {
    farm_owner: [
        { id: 'activity-logs', label: 'Activity Logs', iconName: 'history' },
    ],
    coffee_roaster: [
        { id: 'activity-logs', label: 'Activity Logs', iconName: 'history' },
    ],
    system_administrator: [
        { id: 'activity-logs', label: 'Activity Logs', iconName: 'history' },
        { id: 'manage-users', label: 'Manage Users', iconName: 'account-group' },
        { id: 'server', label: 'Server', iconName: 'server' },
    ],
}

type DrawerContextValue = {
    open: () => void
    close: () => void
    isOpen: boolean
}

const DrawerContext = createContext<DrawerContextValue | undefined>(undefined)

/** Opens and closes the shared navigation drawer from any screen. */
export function useDrawer(): DrawerContextValue {
    const ctx = useContext(DrawerContext)
    if (!ctx) {
        throw new Error('useDrawer must be used inside a DrawerProvider')
    }
    return ctx
}

/**
 * Renders the drawer once, above whatever it wraps.
 *
 * The designs show the drawer over Home, Server SysAd and others, so it belongs
 * here rather than inside a single screen.
 */
/**
 * Maps a drawer item to a route. Items without an entry here just close the
 * drawer, so a destination can be listed before its screen exists.
 */
const ROUTE_BY_ITEM: Partial<Record<string, ParamlessRoute>> = {
    'activity-logs': 'ActivityLogs',
}

export default function DrawerProvider({ children }: { children: ReactNode }) {
    const navigation = useNavigation<StackNavigationProp<RootStackParams>>()
    const [isOpen, setIsOpen] = useState(false)
    const { data: user, reload: reloadUser } = useCurrentUser()

    // The drawer's name and location change when Edit Information saves
    useRefreshOnFocus(reloadUser)

    const open = useCallback(() => setIsOpen(true), [])
    const close = useCallback(() => setIsOpen(false), [])
    const value = useMemo(() => ({ open, close, isOpen }), [open, close, isOpen])

    const items = user ? ITEMS_BY_ROLE[user.role] ?? [] : []

    function handleSelect(item: DrawerItem) {
        close()
        const route = ROUTE_BY_ITEM[item.id]
        if (route) navigation.navigate(route)
    }

    function handleLogout() {
        clearSession()
        clearPersistedSession()
        close()
        navigation.reset({ index: 0, routes: [{ name: 'Auth' }] })
    }

    return (
        <DrawerContext.Provider value={value}>
            {children}
            <AppDrawer
                visible={isOpen}
                onClose={close}
                user={user}
                items={items}
                onSelect={handleSelect}
                onLogout={handleLogout}
            />
        </DrawerContext.Provider>
    )
}
