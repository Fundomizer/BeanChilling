import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * How far this phone has read the notifications, per signed-in user: the
 * highest activity-log id they have opened the page on. Anything newer is
 * unread and lights the bell.
 *
 * Kept on the phone rather than on the server: it costs no schema change, and
 * the worst case is that a second device shows an alert as new once.
 */
const key = (userId: number) => `beanchilling.notifications.seen.${userId}`

/** 0 when nothing has been read yet, so everything counts as unread. */
export async function getSeenLogId(userId: number): Promise<number> {
    try {
        const stored = await AsyncStorage.getItem(key(userId))
        const parsed = stored ? Number(stored) : 0
        return Number.isFinite(parsed) ? parsed : 0
    } catch {
        return 0
    }
}

export async function setSeenLogId(userId: number, logId: number): Promise<void> {
    try {
        await AsyncStorage.setItem(key(userId), String(logId))
    } catch {
        // Not being able to remember only means the bell stays lit
    }
}
