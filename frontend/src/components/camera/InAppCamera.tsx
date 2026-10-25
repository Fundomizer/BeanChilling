import { useRef, useState } from 'react';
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
};

/** Camera preview with a shutter, plus optional Cancel and gallery buttons; camera permission must already be granted. */
export default function InAppCamera({ onCapture, onCancel, onPickFromGallery, hint, notice }: Props) {
    const cameraRef = useRef<CameraApi>(null);
    const [capturing, setCapturing] = useState(false);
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
        } catch {
            setError('Could not take the photo. Try again.');
            setCapturing(false);
        }
    }

    return (
        <View style={styles.root}>
            <View style={styles.preview}>
                <Camera ref={cameraRef} style={styles.camera} shutterPhotoSound={false} />
                {hint && <Text style={styles.hint} pointerEvents="none">{hint}</Text>}
            </View>

            {message && <Text style={styles.errorText}>{message}</Text>}

            <View style={[styles.controls, { paddingBottom: 20 + bottomSpace }]}>
                {onCancel ? (
                    <Pressable accessibilityLabel="Cancel" style={styles.sideButton} onPress={onCancel} hitSlop={12}>
                        <Text style={styles.sideButtonLabel}>Cancel</Text>
                    </Pressable>
                ) : (
                    <View style={styles.sideButton} />
                )}
                <Pressable
                    accessibilityLabel="Take photo"
                    onPress={capture}
                    disabled={capturing}
                    style={[styles.shutter, capturing && styles.shutterDisabled]}
                >
                    <View style={styles.shutterInner} />
                </Pressable>
                {onPickFromGallery ? (
                    <Pressable
                        accessibilityLabel="Choose from gallery"
                        style={styles.sideButton}
                        onPress={onPickFromGallery}
                        disabled={capturing}
                        hitSlop={12}
                    >
                        <MaterialDesignIcons name={'image-outline' as never} size={30} color={COLORS.white} />
                    </Pressable>
                ) : (
                    <View style={styles.sideButton} />
                )}
            </View>
        </View>
    );
}
