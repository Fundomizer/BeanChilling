import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NotificationsScreen from '../src/screens/home/NotificationsScreen';
import NotificationBell from '../src/components/dashboard/NotificationBell';
import DashboardHeader from '../src/components/dashboard/DashboardHeader';
import ListRow from '../src/components/common/ListRow';
import { getNotifications } from '../src/services/notifications/getNotifications';
import { getSeenLogId, setSeenLogId } from '../src/services/notifications/notificationsSeen';

/**
 * The bell on Home and the page it opens (thesis Figures 8 and 28).
 */

const mockGetJson = jest.fn();
jest.mock('../src/services/apiClient', () => ({
    getJson: (...args: unknown[]) => mockGetJson(...args),
    ServerUnreachableError: class ServerUnreachableError extends Error {},
}));
jest.mock('../src/services/auth/session', () => ({
    getSession: () => ({ user: { user_id: 5 } }),
}));
jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ goBack: jest.fn(), navigate: jest.fn() }),
}));
jest.mock('@react-native-async-storage/async-storage', () => {
    let store: Record<string, string> = {};
    return {
        __esModule: true,
        default: {
            setItem: jest.fn(async (key: string, value: string) => { store[key] = value; }),
            getItem: jest.fn(async (key: string) => store[key] ?? null),
            removeItem: jest.fn(async (key: string) => { delete store[key]; }),
            clear: jest.fn(async () => { store = {}; }),
        },
    };
});

const FEED = {
    enabled: true,
    items: [
        { log_id: 30, title: 'Harvest logged - 12kg', description: '12 kg recorded against Highland Farm.', date: '2026-09-26', time: '10:05:00', category: 'record', topic: 'harvest' },
        { log_id: 20, title: 'New plant added - Tree A', description: 'A new arabica tree was documented on Highland Farm.', date: '2026-09-26', time: '09:30', category: 'tree', topic: 'farm' },
        { log_id: 10, title: 'Farm shared with you - Highland Farm', description: 'Robe Abadecio shared Highland Farm with you.', date: '2026-09-25', time: '08:00:00', category: 'access', topic: 'farm' },
    ],
};

async function flush() {
    await ReactTestRenderer.act(async () => {
        await new Promise((resolve) => setImmediate(resolve))
    })
}

async function renderPage() {
    let tree!: ReactTestRenderer.ReactTestRenderer
    await ReactTestRenderer.act(async () => {
        tree = ReactTestRenderer.create(<NotificationsScreen />)
    })
    await flush()
    await flush()
    return tree
}

function texts(tree: ReactTestRenderer.ReactTestRenderer) {
    return tree.root.findAllByType(Text).map((node) => String(node.props.children))
}

beforeEach(async () => {
    mockGetJson.mockReset()
    ;(AsyncStorage.clear as jest.Mock)()
})

describe('getNotifications', () => {
    test('maps the server rows, stitching date and time into one instant', async () => {
        mockGetJson.mockResolvedValueOnce(FEED)

        const feed = await getNotifications()

        expect(feed.enabled).toBe(true)
        expect(feed.items.map((item) => item.logId)).toEqual([30, 20, 10])
        expect(feed.items[0]).toMatchObject({ title: 'Harvest logged - 12kg', topic: 'harvest', createdAt: '2026-09-26T10:05:00Z' })
        // "09:30" has no seconds
        expect(feed.items[1].createdAt).toBe('2026-09-26T09:30:00Z')
    })

    test('carries the switch being off', async () => {
        mockGetJson.mockResolvedValueOnce({ enabled: false, items: [] })

        expect(await getNotifications()).toEqual({ enabled: false, items: [] })
    })
})

describe('what has been read is remembered per user', () => {
    test('nothing read yet counts as zero', async () => {
        expect(await getSeenLogId(5)).toBe(0)
    })

    test('the highest entry opened is stored and read back', async () => {
        await setSeenLogId(5, 30)

        expect(await getSeenLogId(5)).toBe(30)
        expect(await getSeenLogId(6)).toBe(0)
    })
})

describe('the bell', () => {
    function bell(unread: number) {
        let tree!: ReactTestRenderer.ReactTestRenderer
        ReactTestRenderer.act(() => {
            tree = ReactTestRenderer.create(<NotificationBell unread={unread} onPress={jest.fn()} />)
        })
        return tree
    }

    test('with nothing new it is a plain bell with no count', () => {
        const tree = bell(0)

        expect(tree.root.findByProps({ accessibilityLabel: 'Notifications' })).toBeDefined()
        expect(texts(tree)).toEqual([])
    })

    test('shows how many are new and says so to a screen reader', () => {
        const tree = bell(3)

        expect(tree.root.findByProps({ accessibilityLabel: 'Notifications, 3 unread' })).toBeDefined()
        expect(texts(tree)).toEqual(['3'])
    })

    test('caps the count at 9+', () => {
        expect(texts(bell(14))).toEqual(['9+'])
    })

    test('pressing it goes to the page', () => {
        const onPress = jest.fn()
        let tree!: ReactTestRenderer.ReactTestRenderer
        ReactTestRenderer.act(() => {
            tree = ReactTestRenderer.create(<NotificationBell unread={0} onPress={onPress} />)
        })

        ReactTestRenderer.act(() => { tree.root.findByProps({ accessibilityLabel: 'Notifications' }).props.onPress() })

        expect(onPress).toHaveBeenCalledTimes(1)
    })

    test('the dashboard header carries it at the right of the wordmark', () => {
        let tree!: ReactTestRenderer.ReactTestRenderer
        ReactTestRenderer.act(() => {
            tree = ReactTestRenderer.create(
                <DashboardHeader wordmark="BeanChilling" greeting="Good evening" userName="Aisley" contextLine="1 farm" right={<Text>BELL</Text>} />,
            )
        })

        expect(texts(tree)).toContain('BELL')
    })
})

describe('the notifications page', () => {
    test('lists every notification, newest first, with what it was about', async () => {
        mockGetJson.mockResolvedValue(FEED)

        const tree = await renderPage()
        const rows = tree.root.findAllByType(ListRow)

        expect(rows.map((row) => row.props.title)).toEqual([
            'Harvest logged - 12kg',
            'New plant added - Tree A',
            'Farm shared with you - Highland Farm',
        ])
        expect(rows[0].props.body).toBe('12 kg recorded against Highland Farm.')
        expect(texts(tree)).toContain('You are all updated!')
    })

    test('opening it reads everything, remembered for the next visit', async () => {
        mockGetJson.mockResolvedValue(FEED)

        await renderPage()

        expect(await getSeenLogId(5)).toBe(30)
    })

    test('the entries that were new when it opened carry the unread marker for that visit', async () => {
        await setSeenLogId(5, 20)
        mockGetJson.mockResolvedValue(FEED)

        const tree = await renderPage()
        const rows = tree.root.findAllByType(ListRow)

        // 30 is newer than the 20 already read; 20 and 10 are not
        expect(rows.map((row) => row.props.unread)).toEqual([true, false, false])
    })

    test('a first visit marks everything as new', async () => {
        mockGetJson.mockResolvedValue(FEED)

        const tree = await renderPage()

        expect(tree.root.findAllByType(ListRow).map((row) => row.props.unread)).toEqual([true, true, true])
    })

    test('with none it says so', async () => {
        mockGetJson.mockResolvedValue({ enabled: true, items: [] })

        const tree = await renderPage()

        expect(tree.root.findAllByType(ListRow)).toHaveLength(0)
        expect(texts(tree)).toContain('You have no notifications yet.')
    })

    test('with the switch off it points to Settings and does not mark anything read', async () => {
        mockGetJson.mockResolvedValue({ enabled: false, items: [] })

        const tree = await renderPage()

        expect(texts(tree)).toContain('Notifications are turned off. You can turn them on in Settings.')
        expect(await getSeenLogId(5)).toBe(0)
    })
})
