import { ReactNode, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Camera, CameraApi } from 'react-native-camera-kit';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { shrinkCameraPhoto } from '../../services/photos/capturePhoto';
import { COLORS } from '../../styles/theme';
import { inAppCameraStyles as styles } from '../../styles/camera/inAppCameraStyle';

type Props = {
    onCapture: (uri: string) => void;
    onCancel?: () => void;
    onPickFromGallery?: () => void;
    hint?: string;
    notice?: string | null;
    /**
     * Called with the text of any QR code that comes into view, while the
     * shutter stays available for photos. Lets one camera serve both leaf
     * photos and tree QR tags.
     */
    onReadQr?: (value: string) => void;
    /** Where the phone is, shown above the shutter ("16.4020°N, 120.5990°E · ±6 m"). */
    locationLabel?: string | null;
    /**
     * Add tree takes the tree photo and then the leaf photo on the same
     * camera (Figma redesign: "the camera won't exit"), so the shutter comes
     * back after each photo. `busy` holds it while the last photo is checked.
     */
    stayOpen?: boolean;
    busy?: boolean;
    /** Under the top row: Add tree's "1 · Tree / 2 · Leaf" chips */
    topSlot?: ReactNode;
    /** Left of the shutter instead of the gallery button: the last photo taken */
    thumbnail?: ReactNode;
};

/** The four corner brackets of the viewfinder, by the edges each one touches. */
const CORNERS = [
    { key: 'tl', style: styles.cornerTopLeft },
    { key: 'tr', style: styles.cornerTopRight },
    { key: 'bl', style: styles.cornerBottomLeft },
    { key: 'br', style: styles.cornerBottomRight },
] as const;

/**
 * The app's camera (Figma "Viewfinder" pattern, shared with the QR scanner):
 * a dark full view with a hint at the top, corner brackets, the gallery on
 * the left, a large shutter in the middle and the light on the right. With
 * onCancel a close button sits top left. Camera permission must already be
 * granted.
 */
export default function InAppCamera({ onCapture, onCancel, onPickFromGallery, hint, notice, onReadQr, locationLabel, stayOpen = false, busy = false, topSlot, thumbnail }: Props) {
    const cameraRef = useRef<CameraApi>(null);
    const [capturing, setCapturing] = useState(false);
    const [torchOn, setTorchOn] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const bottomSpace = useBottomSafeSpace();
    const message = error ?? notice;

    async function capture() {
        if (capturing || !cameraRef.current) return;
        setCapturing(true);
        setError(null);
        try {
            const photo = await cameraRef.current.capture();
            onCapture(await shrinkCameraPhoto(photo.uri));
            if (stayOpen) setCapturing(false);
        } catch {
            setError("Couldn't take the photo. Try again.");
            setCapturing(false);
        }
    }

    return (
        <View style={styles.root}>
            <Camera
                ref={cameraRef}
                style={styles.camera}
                shutterPhotoSound={false}
                torchMode={torchOn ? 'on' : 'off'}
                scanBarcode={Boolean(onReadQr)}
                allowedBarcodeTypes={['qr']}
                // Same throttle as the QR-only screen: keeps one tag in frame from firing repeatedly
                scanThrottleDelay={500}
                onReadCode={onReadQr ? (event: { nativeEvent: { codeStringValue: string } }) =>
                    onReadQr(event.nativeEvent.codeStringValue) : undefined}
            />

            <View style={styles.topRow} pointerEvents="box-none">
                {onCancel && (
                    <Pressable accessibilityLabel="Cancel" style={styles.closeButton} onPress={onCancel} hitSlop={12}>
                        <MaterialDesignIcons name="close" size={24} color={COLORS.rdTextInverse} />
                    </Pressable>
                )}
                {/* textBreakStrategy simple: Android's default measured the bold
                    hint too narrow and cut it off ("Now take a photo of one") */}
                {hint && <Text style={[styles.chip, onCancel && { marginHorizontal: 56 }]} pointerEvents="none" textBreakStrategy="simple">{hint}</Text>}
            </View>
            {topSlot}

            <View style={styles.viewfinder} pointerEvents="none">
                {CORNERS.map((corner) => <View key={corner.key} style={[styles.corner, corner.style]} />)}
            </View>

            <View style={[styles.bottom, { paddingBottom: 24 + bottomSpace }]} pointerEvents="box-none">
                {message ? <Text style={[styles.chip, styles.chipNotice]} textBreakStrategy="simple">{message}</Text> : null}
                {locationLabel ? (
                    <View style={styles.locationChip}>
                        <MaterialDesignIcons name="crosshairs-gps" size={18} color={COLORS.rdTextInverse} />
                        <Text style={styles.locationLabel}>{locationLabel}</Text>
                    </View>
                ) : null}

                <View style={styles.controls}>
                    {thumbnail ? thumbnail : onPickFromGallery ? (
                        <Pressable
                            accessibilityLabel="Choose from gallery"
                            style={styles.roundButton}
                            onPress={onPickFromGallery}
                            disabled={capturing}
                            hitSlop={8}
                        >
                            <MaterialDesignIcons name="image-multiple-outline" size={24} color={COLORS.rdTextInverse} />
                        </Pressable>
                    ) : (
                        <View style={styles.roundSpacer} />
                    )}
                    <Pressable
                        accessibilityLabel="Take photo"
                        onPress={capture}
                        disabled={capturing || busy}
                        style={[styles.shutter, (capturing || busy) && styles.shutterDisabled]}
                    >
                        <View style={styles.shutterInner} />
                    </Pressable>
                    {thumbnail && onPickFromGallery ? (
                        // The last photo sits on the left, so the gallery moves right (Figma "camera 2")
                        <Pressable
                            accessibilityLabel="Choose from gallery"
                            style={styles.roundButton}
                            onPress={onPickFromGallery}
                            disabled={capturing || busy}
                            hitSlop={8}
                        >
                            <MaterialDesignIcons name="image-multiple-outline" size={24} color={COLORS.rdTextInverse} />
                        </Pressable>
                    ) : (
                        <Pressable
                            accessibilityLabel={torchOn ? 'Turn the light off' : 'Turn the light on'}
                            style={styles.roundButton}
                            onPress={() => setTorchOn((on) => !on)}
                            hitSlop={8}
                        >
                            <MaterialDesignIcons name={torchOn ? 'flash' : 'flash-off'} size={24} color={COLORS.rdTextInverse} />
                        </Pressable>
                    )}
                </View>
            </View>
        </View>
    );
}
