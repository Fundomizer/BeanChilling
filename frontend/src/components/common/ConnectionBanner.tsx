import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useConnectivity } from '../../hooks/useConnectivity';
import { checkConnectionNow } from '../../services/offline/connectivity';
import { connectionBannerStyles } from '../../styles/common/connectionBannerStyle';

/** How long "Back online" stays up after the server answers again. */
const BACK_ONLINE_MS = 3000

/**
 * The strip under the status bar that says the app is offline, on every
 * screen. Hidden while online; after an outage it says "Back online" briefly
 * so the user knows the data on screen is live again.
 */
export default function ConnectionBanner() {
    const connectivity = useConnectivity()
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

    if (connectivity === 'online') {
        if (!showBackOnline) return null
        return (
            <View style={[connectionBannerStyles.bar, connectionBannerStyles.online]} accessibilityLiveRegion="polite">
                <View style={[connectionBannerStyles.dot, connectionBannerStyles.onlineDot]} />
                <Text style={connectionBannerStyles.label}>Back online</Text>
            </View>
        )
    }

    return (
        <View style={connectionBannerStyles.bar} accessibilityLiveRegion="polite">
            <View style={connectionBannerStyles.dot} />
            <Text style={connectionBannerStyles.label} numberOfLines={1}>
                Offline · showing data saved on this phone
            </Text>
            <Pressable onPress={handleRetry} disabled={checking} hitSlop={8} accessibilityRole="button">
                <Text style={connectionBannerStyles.retry}>{checking ? 'Checking…' : 'Retry'}</Text>
            </Pressable>
        </View>
    )
}
