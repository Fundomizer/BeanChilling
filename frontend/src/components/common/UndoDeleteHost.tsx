import { useEffect, useState } from 'react';
import { Snackbar } from 'react-native-paper';
import { DeletedHarvest, subscribeHarvestDeletes, undoHarvestDelete, UNDO_MS } from '../../services/harvest/deleteHarvest';
import { formatLongDate } from '../../utils/formatHarvestDate';
import { undoDeleteHostStyles as styles } from '../../styles/common/undoDeleteHostStyle';

/**
 * Mounted once at the app root, like ConfirmHost: after a harvest record is
 * deleted the user is usually already back on another screen, so the
 * "Deleted · Undo" bar can't belong to the screen that deleted it.
 */
export default function UndoDeleteHost() {
    const [deleted, setDeleted] = useState<DeletedHarvest | null>(null)

    useEffect(() => subscribeHarvestDeletes(setDeleted), [])

    return (
        <Snackbar
            visible={deleted !== null}
            onDismiss={() => setDeleted(null)}
            // A little under the undo window, so Undo is never offered too late
            duration={UNDO_MS - 500}
            style={styles.snackbar}
            action={deleted ? { label: 'Undo', onPress: () => undoHarvestDelete(deleted.id) } : undefined}
        >
            {deleted
                ? `Harvest deleted · ${formatLongDate(deleted.harvestDate)} · ${deleted.quantity} kg`
                : ''}
        </Snackbar>
    )
}
