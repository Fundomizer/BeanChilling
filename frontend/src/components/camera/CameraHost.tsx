import { useEffect, useRef, useState } from 'react';
import { Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import InAppCamera from './InAppCamera';
import { PhotoResult, registerCameraHost } from '../../services/photos/capturePhoto';
import { inAppCameraStyles } from '../../styles/camera/inAppCameraStyle';

/**
 * Mounted once at the app root so takePhoto() can open the in-app camera from
 * anywhere, including from inside another Modal such as the Add Tree sheet.
 */
export default function CameraHost() {
    const resolver = useRef<((result: PhotoResult) => void) | null>(null);
    const [open, setOpen] = useState(false);
    const insets = useSafeAreaInsets();

    useEffect(() => {
        registerCameraHost((resolve) => {
            resolver.current?.({ status: 'cancelled' });
            resolver.current = resolve;
            setOpen(true);
        });
        return () => registerCameraHost(null);
    }, []);

    function finish(result: PhotoResult) {
        const resolve = resolver.current;
        resolver.current = null;
        setOpen(false);
        resolve?.(result);
    }

    return (
        <Modal
            visible={open}
            animationType="slide"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={() => finish({ status: 'cancelled' })}
        >
            {open && (
                <View style={[inAppCameraStyles.root, { paddingTop: insets.top }]}>
                    <InAppCamera
                        onCapture={(uri) => finish({ status: 'taken', uri })}
                        onCancel={() => finish({ status: 'cancelled' })}
                    />
                </View>
            )}
        </Modal>
    );
}
