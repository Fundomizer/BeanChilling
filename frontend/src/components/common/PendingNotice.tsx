import { Text, View } from 'react-native';
import ActionButton from './ActionButton';
import type { OutboxStatus } from '../../services/offline/outbox';
import { pendingNoticeStyles as styles } from '../../styles/common/pendingNoticeStyle';

interface PendingNoticeProps {
    state: OutboxStatus;
    /** What the record is, e.g. "record" or "tree", for the sentence. */
    noun: string;
    onDiscard: () => void;
    discarding?: boolean;
}

const WHY: Record<OutboxStatus, string> = {
    'pending': "is saved on this phone and hasn't uploaded yet",
    'awaiting-confirmation': 'is waiting for its variety to be confirmed before it uploads',
    'needs-attention': "couldn't be uploaded -- the server turned it down",
};

/**
 * Shown on a record that's still in the outbox. It can't be changed until it
 * has uploaded (editing a change that's still queued would mean merging two
 * versions nobody has seen side by side), so the notice says so and offers
 * the one thing that can be done: discard the waiting change.
 */
export default function PendingNotice({ state, noun, onDiscard, discarding = false }: PendingNoticeProps) {
    return (
        <View style={[styles.box, state === 'needs-attention' && styles.problem]}>
            <Text style={styles.text}>
                This {noun} {WHY[state]}. You can change it once it has uploaded, or discard the waiting change.
            </Text>
            <ActionButton label="Discard waiting change" tone="quiet" onPress={onDiscard} loading={discarding} />
        </View>
    );
}
