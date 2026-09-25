import { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform, Pressable, Text, View } from 'react-native';
import { ActivityIndicator } from 'react-native-paper';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Camera } from 'react-native-camera-kit';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import { ApiError } from '../../services/apiClient';
import { getCoffeeTreeById } from '../../services/gis/getCoffeeMarkers';
import { chooseQrImage } from '../../services/qr/decodeQrImage';
import { parseTreeCode } from '../../services/qr/treeCode';
import { describeApiError } from '../../utils/apiErrorMessage';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { RootStackParams } from '../../types/navigationTypes';
import { COLORS } from '../../styles/theme';
import { scanQrScreenStyles as styles } from '../../styles/farm/scanQrScreenStyle';

type ScanQrNav = StackNavigationProp<RootStackParams, 'ScanQr'>;

// react-native-camera-kit types this event but doesn't export the type from its
// index, so this is the part of it the screen reads.
type ReadCodeEvent = { nativeEvent: { codeStringValue: string } };

type Status =
    | { kind: 'scanning' }
    | { kind: 'reading-image' }
    | { kind: 'looking-up' }
    | { kind: 'error'; message: string };

const NOT_A_TREE_CODE = 'That QR code is not a BeanChilling tree code.';


/**
 * Scans a tree's QR code and opens its profile (thesis 3.1: both a Farm Owner
 * and a Coffee Roaster can "scan a tree's QR code to retrieve its profile").
 * The code only carries the tree's id, not which farm it belongs to, so this
 * looks the tree up directly (GET /api/coffee-trees/<id>) rather than through
 * a specific farm's map -- the same screen works from either role's map.
 *
 * Figure 34 offers two ways in: point the camera at the code, or upload a
 * picture of one from the gallery. Both end up in `openTree`, so a code is
 * checked and looked up the same way whichever way it arrived.
 */
export default function ScanQrScreen() {
    const navigation = useNavigation<ScanQrNav>();
    // Stops the camera decoding frames once this screen isn't the one on
    // screen -- otherwise a code could still fire navigation from underneath
    // whatever got pushed on top of it.
    const isFocused = useIsFocused();
    // The footer pads itself past the phone's navigation bar (the Upload
    // button used to sit under it, so tapping it pressed Home)
    const bottomSpace = useBottomSafeSpace();

    const [permission, setPermission] = useState<'checking' | 'granted' | 'denied'>('checking');
    const [status, setStatus] = useState<Status>({ kind: 'scanning' });
    // A code keeps firing onReadCode for as long as it's in frame; this is
    // the one thing standing between that and firing the lookup (and the
    // eventual navigation) more than once for the same code. It also covers
    // the gallery path, so a picture can't be read while a lookup is running.
    const busy = useRef(false);

    useEffect(() => {
        let cancelled = false;

        async function requestPermission() {
            if (Platform.OS !== 'android') {
                setPermission('granted'); // iOS isn't part of this project's target platform
                return;
            }
            const outcome = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
            if (!cancelled) {
                setPermission(outcome === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : 'denied');
            }
        }

        requestPermission();
        return () => {
            cancelled = true;
        };
    }, []);

    /** Checks what a code says and opens that tree, or explains why it can't. */
    const openTree = useCallback(async (value: string) => {
        const treeId = parseTreeCode(value);
        if (!treeId) {
            setStatus({ kind: 'error', message: NOT_A_TREE_CODE });
            return;
        }

        busy.current = true;
        setStatus({ kind: 'looking-up' });
        try {
            const tree = await getCoffeeTreeById(treeId);
            navigation.replace('TreeDetails', { tree });
        } catch (cause) {
            const notFound = cause instanceof ApiError && cause.status === 404;
            setStatus({
                kind: 'error',
                message: notFound
                    ? "This tree's QR code doesn't match any tree you can view."
                    : describeApiError(cause, {}, 'Could not look up this tree. Try again.'),
            });
            busy.current = false;
        }
    }, [navigation]);

    function handleReadCode(event: ReadCodeEvent) {
        if (busy.current) return;
        openTree(event.nativeEvent.codeStringValue);
    }

    async function handleUploadPress() {
        if (busy.current) return;

        busy.current = true;
        setStatus({ kind: 'reading-image' });
        const result = await chooseQrImage();
        busy.current = false;

        switch (result.status) {
            case 'found':
                openTree(result.value);
                return;
            case 'cancelled':
                setStatus({ kind: 'scanning' });
                return;
            case 'no-code':
                setStatus({ kind: 'error', message: 'No QR code could be found in that picture.' });
                return;
            case 'unsupported':
                setStatus({ kind: 'error', message: 'That picture could not be read. Try a PNG or JPEG.' });
                return;
            case 'failed':
                setStatus({ kind: 'error', message: result.reason });
                return;
        }
    }

    const working = status.kind === 'looking-up' || status.kind === 'reading-image';

    return (
        <View style={styles.root}>
            <ScreenHeader title="Scan QR Code" left="back" onLeftPress={() => navigation.goBack()} />

            <View style={styles.cameraArea}>
                {permission === 'granted' && isFocused && (
                    <Camera
                        style={styles.camera}
                        scanBarcode
                        allowedBarcodeTypes={['qr']}
                        onReadCode={handleReadCode}
                        // The frame's already throttled to real capture speed; this
                        // just keeps a slow lookup from being interrupted by more
                        // decodes of the same code while it's still in frame.
                        scanThrottleDelay={500}
                    />
                )}

                {permission === 'denied' && (
                    <View style={styles.messageBox}>
                        <Text style={styles.message}>
                            Camera access is off. Enable it in this app's system settings to scan a QR code,
                            or upload a picture of one below.
                        </Text>
                    </View>
                )}

                {permission === 'granted' && (
                    <View style={styles.frameGuide} pointerEvents="none" />
                )}
            </View>

            <View style={[styles.footer, { paddingBottom: styles.footer.paddingVertical + bottomSpace }]}>
                <View style={styles.statusBar}>
                    {working && <ActivityIndicator size="small" />}
                    {status.kind === 'scanning' && (
                        <Text style={styles.statusText}>Point the camera at a tree's QR code.</Text>
                    )}
                    {status.kind === 'reading-image' && <Text style={styles.statusText}>Reading the picture...</Text>}
                    {status.kind === 'looking-up' && <Text style={styles.statusText}>Looking up this tree...</Text>}
                    {status.kind === 'error' && <Text style={styles.errorText}>{status.message}</Text>}
                </View>

                <Pressable
                    onPress={handleUploadPress}
                    disabled={working}
                    style={[styles.uploadButton, working && styles.uploadButtonDisabled]}
                >
                    <MaterialDesignIcons name={'image-outline' as never} size={18} color={COLORS.arabicaGreenDeep} />
                    <Text style={styles.uploadButtonLabel}>Upload QR Code Image</Text>
                </Pressable>
            </View>
        </View>
    );
}
