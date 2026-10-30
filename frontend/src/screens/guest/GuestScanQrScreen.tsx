import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from 'react-native-paper';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Camera } from 'react-native-camera-kit';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { useTreeQrScan } from '../../hooks/useTreeQrScan';
import { guestScanQrStyles as styles } from '../../styles/guest/guestScanQrStyles';
import { COLORS } from '../../styles/theme';
import { CoffeeTree } from '../../types/GISTypes';
import { RootStackParams } from '../../types/navigationTypes';

type GuestScanNav = StackNavigationProp<RootStackParams, 'GuestScanQr'>;

/** The four corner brackets of the viewfinder, by the edges each one touches. */
const CORNERS = [
    { key: 'tl', style: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 12 } },
    { key: 'tr', style: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 12 } },
    { key: 'bl', style: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 12 } },
    { key: 'br', style: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 12 } },
] as const

/**
 * The roaster's QR scanner (Figma "ScanQr · Roaster"): a full camera on dark
 * ground with a viewfinder, a gallery button and a torch toggle. A tree's code
 * opens its read-only page.
 */
export default function GuestScanQrScreen() {
    const navigation = useNavigation<GuestScanNav>()
    // Stops decoding once another screen is on top, so a code in frame can't
    // navigate from underneath it
    const isFocused = useIsFocused()
    const bottomSpace = useBottomSafeSpace()
    const [torchOn, setTorchOn] = useState(false)

    const openTree = useCallback((tree: CoffeeTree) => navigation.replace('GuestTreeDetails', { tree }), [navigation])
    const { permission, status, working, readCode, uploadImage } = useTreeQrScan(openTree)

    const hint = status.kind === 'error'
        ? status.message
        : status.kind === 'looking-up'
            ? 'Looking up this tree...'
            : status.kind === 'reading-image'
                ? 'Reading the picture...'
                : permission === 'denied'
                    ? 'Camera access is off. Allow it in settings, or pick a picture of the code.'
                    : 'Point the camera at the QR tag on the tree'

    return (
        <View style={styles.screen}>
            <ScreenHeader title="Scan QR code" left="back" variant="appBarDark" onLeftPress={() => navigation.goBack()} />

            <View style={styles.cameraArea}>
                {permission === 'granted' && isFocused && (
                    <Camera
                        style={StyleSheet.absoluteFill}
                        scanBarcode
                        allowedBarcodeTypes={['qr']}
                        onReadCode={(event: { nativeEvent: { codeStringValue: string } }) => readCode(event.nativeEvent.codeStringValue)}
                        torchMode={torchOn ? 'on' : 'off'}
                        scanThrottleDelay={500}
                    />
                )}

                <View style={styles.hintChip}>
                    {working && <ActivityIndicator size="small" color={COLORS.rdTextInverse} />}
                    <Text style={styles.hintLabel}>{hint}</Text>
                </View>

                <View style={styles.viewfinder} pointerEvents="none">
                    {CORNERS.map((corner) => (
                        <View key={corner.key} style={[styles.corner, corner.style]} />
                    ))}
                </View>

                <View style={[styles.controls, { paddingBottom: 24 + bottomSpace }]}>
                    <Pressable
                        onPress={uploadImage}
                        disabled={working}
                        style={styles.roundButton}
                        accessibilityRole="button"
                        accessibilityLabel="Choose a picture of a QR code"
                    >
                        <MaterialDesignIcons name="image-multiple-outline" size={24} color={COLORS.rdTextInverse} />
                    </Pressable>
                    <Pressable
                        onPress={() => setTorchOn((on) => !on)}
                        disabled={permission !== 'granted'}
                        style={styles.roundButton}
                        accessibilityRole="button"
                        accessibilityLabel={torchOn ? 'Turn the light off' : 'Turn the light on'}
                    >
                        <MaterialDesignIcons name={torchOn ? 'flash' : 'flash-off'} size={24} color={COLORS.rdTextInverse} />
                    </Pressable>
                </View>
            </View>
        </View>
    )
}
