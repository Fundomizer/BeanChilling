import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { DestructiveConfirmation, registerConfirmHost } from '../../utils/confirmDestructive';
import { confirmHostStyles as styles } from '../../styles/common/confirmHostStyle';
import { COLORS } from '../../styles/theme';

type Request = DestructiveConfirmation & { resolve: (confirmed: boolean) => void };

/**
 * Mounted once at the app root so confirmDestructive() can show the design's
 * dialog (Figma "delete farm, confirm" / "delete tree, confirm") from any
 * screen: the question, what goes with it, Cancel, and the action in red.
 * Backing out is the easy path: Cancel, Back, or a tap outside.
 */
export default function ConfirmHost() {
    const [request, setRequest] = useState<Request | null>(null);

    useEffect(() => {
        registerConfirmHost((next) => setRequest(next));
        return () => registerConfirmHost(null);
    }, []);

    function finish(confirmed: boolean) {
        request?.resolve(confirmed);
        setRequest(null);
    }

    return (
        <Modal visible={request !== null} transparent animationType="fade" onRequestClose={() => finish(false)} statusBarTranslucent>
            <Pressable style={styles.scrim} onPress={() => finish(false)}>
                {request && (
                    <Pressable style={styles.dialog} onPress={() => undefined}>
                        <Text style={styles.title}>{request.title}</Text>
                        <Text style={styles.message}>{request.message}</Text>
                        {request.emphasis === 'cancel' ? (
                            <View style={styles.actions}>
                                <Pressable onPress={() => finish(false)} style={styles.keep} accessibilityRole="button" accessibilityLabel={request.cancelLabel ?? 'Cancel'}>
                                    <Text style={styles.confirmLabel}>{request.cancelLabel ?? 'Cancel'}</Text>
                                </Pressable>
                                <Pressable onPress={() => finish(true)} style={styles.cancel} accessibilityRole="button" accessibilityLabel={request.confirmLabel}>
                                    <Text style={styles.dangerText}>{request.confirmLabel}</Text>
                                </Pressable>
                            </View>
                        ) : (
                            <View style={styles.actions}>
                                <Pressable onPress={() => finish(false)} style={styles.cancel} accessibilityRole="button" accessibilityLabel={request.cancelLabel ?? 'Cancel'}>
                                    <Text style={styles.cancelLabel}>{request.cancelLabel ?? 'Cancel'}</Text>
                                </Pressable>
                                <Pressable onPress={() => finish(true)} style={styles.confirm} accessibilityRole="button" accessibilityLabel={request.confirmLabel}>
                                    <MaterialDesignIcons name="trash-can-outline" size={22} color={COLORS.rdOnPrimary} />
                                    <Text style={styles.confirmLabel}>{request.confirmLabel}</Text>
                                </Pressable>
                            </View>
                        )}
                    </Pressable>
                )}
            </Pressable>
        </Modal>
    );
}
