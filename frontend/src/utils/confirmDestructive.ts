import { Alert } from 'react-native';

export type DestructiveConfirmation = {
    /** A question naming the exact thing, e.g. `Delete tree SCP-01-A001?` */
    title: string;
    /** What goes with it, and that it can't be undone. */
    message: string;
    /** The action itself, e.g. "Delete tree" -- never a bare "OK". */
    confirmLabel: string;
    /** The way out, when "Cancel" isn't the clearest name for it ("Keep it", "Stay signed in"). */
    cancelLabel?: string;
    /**
     * Which button is the filled one. Deleting fills the action (red); signing
     * out with unsent changes fills staying signed in, the safer choice.
     */
    emphasis?: 'confirm' | 'cancel';
};

type ConfirmHost = (request: DestructiveConfirmation & { resolve: (confirmed: boolean) => void }) => void;

let host: ConfirmHost | null = null;

/** Set by components/common/ConfirmHost, mounted once at the app root. */
export function registerConfirmHost(next: ConfirmHost | null) {
    host = next;
}

/**
 * Asks before something that can't be undone, and resolves true only if the
 * user picks the destructive option.
 *
 * Shown in the app's own dialog (ConfirmHost) when it is mounted, and in the
 * phone's dialog otherwise. Either way the button names the action rather
 * than saying "OK", and backing out is the easy path: Cancel, the Back
 * button, or tapping outside the dialog all keep the record.
 */
export function confirmDestructive(request: DestructiveConfirmation): Promise<boolean> {
    return new Promise((resolve) => {
        if (host) {
            host({ ...request, resolve });
            return;
        }
        Alert.alert(
            request.title,
            request.message,
            [
                { text: request.cancelLabel ?? 'Cancel', style: 'cancel', onPress: () => resolve(false) },
                { text: request.confirmLabel, style: 'destructive', onPress: () => resolve(true) },
            ],
            { cancelable: true, onDismiss: () => resolve(false) },
        );
    });
}
