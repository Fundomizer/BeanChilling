import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import ActionButton from '../../components/common/ActionButton';
import ListScreen from '../../components/common/ListScreen';
import OptionPills, { PillOption } from '../../components/common/OptionPills';
import { useConnectivity } from '../../hooks/useConnectivity';
import { useOutbox } from '../../hooks/useOutbox';
import { OutboxEntry } from '../../services/offline/outbox';
import { fileUri } from '../../services/offline/photoFiles';
import { confirmTreeVariety, discardChange, retryChange } from '../../services/offline/sync';
import { NOT_A_LEAF_WARNING } from '../../services/photos/foliageCheck';
import { pendingChangesStyles as styles } from '../../styles/home/pendingChangesStyle';
import { COLORS } from '../../styles/theme';
import { confirmDestructive } from '../../utils/confirmDestructive';
import { formatRelativeTime } from '../../utils/formatRelativeTime';
import { formatHarvestDate } from '../../utils/formatHarvestDate';

type Variety = 'arabica' | 'robusta'

const VARIETIES: PillOption<Variety>[] = [
    { value: 'arabica', label: 'Arabica', tint: COLORS.arabicaGreenDeep },
    { value: 'robusta', label: 'Robusta', tint: COLORS.amber },
]

const VARIETY_NAMES: Record<Variety, string> = { arabica: 'Arabica', robusta: 'Robusta' }

/** What the change is, in the user's words, e.g. "New tree: Arabica 3". */
function describe(entry: OutboxEntry): { title: string; place: string } {
    switch (entry.kind) {
        case 'harvest.create':
            return { title: `New harvest record (${formatHarvestDate(entry.body.harvest_date)})`, place: entry.farmName }
        case 'harvest.update':
            return { title: `Edited harvest record (${formatHarvestDate(entry.body.harvest_date)})`, place: entry.farmName }
        case 'tree.create':
            return { title: `New tree: ${entry.body.name}`, place: entry.farmName }
        case 'tree.update':
            return { title: `Edited tree: ${entry.body.name}`, place: '' }
        case 'tree.delete':
            return { title: `Deleted tree: ${entry.name}`, place: '' }
    }
}

/**
 * Everything saved on this phone that hasn't reached the server yet, opened
 * from the banner. Each change says where it stands and what can be done:
 * waiting (nothing to do), turned down by the server (the reason, Try again,
 * Discard), or a tree added offline whose leaf photo has now been classified
 * -- the farmer confirms or corrects the variety before it's uploaded
 * (Objective 3), exactly as when adding one online.
 */
export default function PendingChangesScreen() {
    const navigation = useNavigation()
    const entries = useOutbox()
    const connectivity = useConnectivity()

    return (
        <ListScreen<OutboxEntry>
            title="Pending Changes"
            onBack={() => navigation.goBack()}
            items={entries}
            loading={false}
            contentInset="inset"
            keyExtractor={(entry) => entry.id}
            header={
                entries.length > 0 ? (
                    <Text style={styles.intro}>
                        {connectivity === 'offline'
                            ? "Saved on this phone. They'll upload by themselves once the server can be reached."
                            : 'Saved on this phone and not on the server yet.'}
                    </Text>
                ) : undefined
            }
            footerText={entries.length === 0 ? 'Nothing is waiting to upload.' : undefined}
            renderItem={(entry) => <PendingChange entry={entry} offline={connectivity === 'offline'} />}
        />
    )
}

function PendingChange({ entry, offline }: { entry: OutboxEntry; offline: boolean }) {
    const { title, place } = describe(entry)
    const [busy, setBusy] = useState(false)

    async function handleDiscard() {
        const confirmed = await confirmDestructive({
            title: 'Discard this change?',
            message: `"${title}" hasn't been uploaded, so discarding it loses it for good.`,
            confirmLabel: 'Discard',
        })
        if (!confirmed) return
        setBusy(true)
        await discardChange(entry)
    }

    async function handleRetry() {
        setBusy(true)
        await retryChange(entry)
        setBusy(false)
    }

    return (
        <View style={styles.card}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.meta}>
                {[place, `saved ${formatRelativeTime(new Date(entry.createdAt).toISOString())}`]
                    .filter(Boolean)
                    .join(' · ')}
            </Text>

            {entry.status === 'pending' && (
                <Text style={styles.status}>
                    {offline ? 'Waiting to upload.' : 'Uploading…'}
                </Text>
            )}

            {entry.status === 'needs-attention' && (
                <Text style={styles.problem}>Couldn't upload: {entry.problem}</Text>
            )}

            {entry.kind === 'tree.create' && entry.status === 'awaiting-confirmation' && (
                <ConfirmVariety entry={entry} disabled={busy} onConfirmed={() => setBusy(true)} />
            )}

            <View style={styles.actions}>
                {entry.status === 'needs-attention' && (
                    <View style={styles.action}>
                        <ActionButton label="Try again" tone="outline" onPress={handleRetry} disabled={busy || offline} />
                    </View>
                )}
                <View style={styles.action}>
                    <ActionButton label="Discard" tone="quiet" onPress={handleDiscard} disabled={busy} />
                </View>
            </View>
        </View>
    )
}

/**
 * The classifier only runs once the phone is back online, so a tree added
 * offline gets its suggested variety here -- defaulted to the suggestion (or
 * to what the farmer picked in the field, if there's none), always theirs to
 * change, and only uploaded once they've confirmed it.
 */
function ConfirmVariety({
    entry,
    disabled,
    onConfirmed,
}: {
    entry: OutboxEntry & { kind: 'tree.create' }
    disabled: boolean
    onConfirmed: () => void
}) {
    const suggestion = entry.suggestion
    const [variety, setVariety] = useState<Variety>(suggestion?.variety ?? entry.body.type)

    return (
        <View style={styles.confirm}>
            {entry.leafPhoto && <Image source={{ uri: fileUri(entry.leafPhoto) }} style={styles.leafPhoto} />}

            <Text style={styles.status}>
                {suggestion
                    ? `Suggested from the leaf photo: ${VARIETY_NAMES[suggestion.variety]} `
                        + `(${Math.round(suggestion.confidence * 100)}% confidence). Confirm or correct it:`
                    : "A variety couldn't be suggested from the leaf photo. Choose it yourself:"}
            </Text>
            {suggestion?.looksLikeLeaf === false && <Text style={styles.problem}>{NOT_A_LEAF_WARNING}</Text>}

            <OptionPills options={VARIETIES} selected={variety} onSelect={setVariety} />

            <ActionButton
                label={`Confirm ${VARIETY_NAMES[variety]} and upload`}
                icon="check"
                onPress={() => {
                    onConfirmed()
                    confirmTreeVariety(entry, variety)
                }}
                disabled={disabled}
            />
        </View>
    )
}
