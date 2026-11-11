import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useConnectivity } from '../../hooks/useConnectivity';
import { needsUser, useOutbox } from '../../hooks/useOutbox';
import { navigationRef } from '../../navigation/navigationRef';
import { checkConnectionNow } from '../../services/offline/connectivity';
import { connectionBannerStyles } from '../../styles/common/connectionBannerStyle';

/** How long "Back online" stays up after the server answers again. */
const BACK_ONLINE_MS = 3000

const changes = (count: number) => (count === 1 ? '1 change' : `${count} changes`)

function openPendingChanges() {
    if (navigationRef.isReady()) navigationRef.navigate('PendingChanges')
}

/**
 * The strip under the status bar that says what the app can't do right now,
 * on every screen:
 * - offline, and how many changes are saved on the phone waiting to upload;
 * - back online, briefly, so the user knows the data on screen is live again;
 * - changes still uploading, or ones that need the user (the server turned
 *   them down, or a tree added offline needs its variety confirmed).
 * Whenever changes are waiting, Review opens the list of them.
 */
/**
 * The banner while the server can't be reached. The app only knows the server
 * didn't answer, not whether the phone itself is offline, so it says that: with
 * the phone online and the server down it said "Offline" (QA 2026-11-09, B12).
 */
export function unreachableBannerText(waiting: number): string {
    return waiting > 0
        ? `Can't reach the server · ${changes(waiting)} saved on this phone`
        : "Can't reach the server · showing data saved on this phone"
}

export default function ConnectionBanner() {
    const connectivity = useConnectivity()
    const outbox = useOutbox()
    const [showBackOnline, setShowBackOnline] = useState(false)
    const [checking, setChecking] = useState(false)
    const wasOffline = useRef(false)

    useEffect(() => {
        if (connectivity === 'offline') {
            wasOffline.current = true
            setShowBackOnline(false)
            return
        }
        if (!wasOffline.current) return

        wasOffline.current = false
        setShowBackOnline(true)
        const timer = setTimeout(() => setShowBackOnline(false), BACK_ONLINE_MS)
        return () => clearTimeout(timer)
    }, [connectivity])

    async function handleRetry() {
        setChecking(true)
        await checkConnectionNow()
        setChecking(false)
    }

    const needingUser = outbox.filter(needsUser).length
    const uploading = outbox.length - needingUser

    const review = outbox.length > 0 && (
        <Pressable onPress={openPendingChanges} hitSlop={12} accessibilityRole="button">
            <Text style={connectionBannerStyles.retry}>Review</Text>
        </Pressable>
    )

    if (connectivity === 'offline') {
        return (
            <View style={connectionBannerStyles.bar} accessibilityLiveRegion="polite">
                <View style={connectionBannerStyles.dot} />
                <Text style={connectionBannerStyles.label} numberOfLines={2}>
                    {unreachableBannerText(outbox.length)}
                </Text>
                {review}
                <Pressable onPress={handleRetry} disabled={checking} hitSlop={12} accessibilityRole="button">
                    <Text style={connectionBannerStyles.retry}>{checking ? 'Checking…' : 'Retry'}</Text>
                </Pressable>
            </View>
        )
    }

    if (needingUser > 0) {
        return (
            <View style={[connectionBannerStyles.bar, connectionBannerStyles.attention]} accessibilityLiveRegion="polite">
                <View style={[connectionBannerStyles.dot, connectionBannerStyles.onlineDot]} />
                <Text style={connectionBannerStyles.label} numberOfLines={2}>
                    {`${changes(needingUser)} ${needingUser === 1 ? 'needs' : 'need'} your attention`}
                </Text>
                {review}
            </View>
        )
    }

    if (showBackOnline || uploading > 0) {
        return (
            <View style={[connectionBannerStyles.bar, connectionBannerStyles.online]} accessibilityLiveRegion="polite">
                <View style={[connectionBannerStyles.dot, connectionBannerStyles.onlineDot]} />
                <Text style={connectionBannerStyles.label} numberOfLines={2}>
                    {uploading > 0 ? `Uploading ${changes(uploading)} saved on this phone…` : 'Back online'}
                </Text>
                {review}
            </View>
        )
    }

    return null
}
