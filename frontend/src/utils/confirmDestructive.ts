import { Alert } from 'react-native';

type DestructiveConfirmation = {
    /** A question naming the exact thing, e.g. `Delete "Tree 1"?` */
    title: string;
    /** What goes with it, and that it can't be undone. */
    message: string;
    /** The action itself, e.g. "Delete tree" -- never a bare "OK". */
    confirmLabel: string;
};

/**
 * Asks before something that can't be undone, and resolves true only if the
 * user picks the destructive option.
 *
 * Uses the phone's own dialog, so it looks as serious as it is. The button
 * names the action rather than saying "OK", so the choice reads at a glance.
 * Backing out is always the easy path: Cancel, the Back button, or tapping
 * outside the dialog all keep the record.
 */
export function confirmDestructive({ title, message, confirmLabel }: DestructiveConfirmation): Promise<boolean> {
    return new Promise((resolve) => {
        Alert.alert(
            title,
            message,
            [
                { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
                { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
            ],
            { cancelable: true, onDismiss: () => resolve(false) },
        );
    });
}
