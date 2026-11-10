import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ActionButton from '../../components/common/ActionButton';
import ScreenHeader from '../../components/common/ScreenHeader';
import { useConnectivity } from '../../hooks/useConnectivity';
import { useOutbox } from '../../hooks/useOutbox';
import { OutboxEntry } from '../../services/offline/outbox';
import { fileUri } from '../../services/offline/photoFiles';
import { confirmTreeVariety, discardChange, retryChange } from '../../services/offline/sync';
import { NOT_A_LEAF_WARNING } from '../../services/photos/foliageCheck';
import { pendingChangesStyles as styles } from '../../styles/home/pendingChangesStyle';
import { COLORS } from '../../styles/theme';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { confirmDestructive } from '../../utils/confirmDestructive';
import { formatRelativeTime } from '../../utils/formatRelativeTime';
import { formatHarvestDate } from '../../utils/formatHarvestDate';

type Variety = 'arabica' | 'robusta'

const VARIETY_NAMES: Record<Variety, string> = { arabica: 'Arabica', robusta: 'Robusta' }

/** What the change is, in the user's words, e.g. "New tree: Arabica 3". */
function describe(entry: OutboxEntry): { title: string; place: string } {
    switch (entry.kind) {
        case 'harvest.create':
            return { title: `New harvest record (${formatHarvestDate(entry.body.harvest_date)})`, place: entry.farmName }
        case 'harvest.update':
            return { title: `Edited harvest record (${formatHarvestDate(entry.body.harvest_date)})`, place: entry.farmName }
        case 'harvest.delete':
            return { title: `Deleted harvest record (${formatHarvestDate(entry.harvestDate)})`, place: entry.farmName }
        case 'tree.create':
            return { title: `New tree: ${entry.body.name || VARIETY_NAMES[entry.body.type]}`, place: entry.farmName }
        case 'tree.update':
            return { title: `Edited tree: ${entry.body.name || VARIETY_NAMES[entry.body.type]}`, place: '' }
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
    const bottomSpace = useBottomSafeSpace()

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="Pending changes" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />
            <ScrollView contentContainerStyle={[styles.list, { paddingBottom: 16 + bottomSpace }]}>
                {entries.length > 0 ? (
                    <Text style={styles.intro}>
                        {connectivity === 'offline'
                            ? "Saved on this phone. They'll upload by themselves once the server can be reached."
                            : 'Saved on this phone and not on the server yet.'}
                    </Text>
                ) : (
                    <Text style={styles.empty}>Nothing is waiting to upload.</Text>
                )}
                {entries.map((entry) => <PendingChange key={entry.id} entry={entry} offline={connectivity === 'offline'} />)}
            </ScrollView>
        </View>
    )
}

function PendingChange({ entry, offline }: { entry: OutboxEntry; offline: boolean }) {
    const { title, place } = describe(entry)
    const [busy, setBusy] = useState(false)

    async function handleDiscard() {
        const noun = entry.kind.startsWith('harvest') ? 'harvest record' : entry.kind === 'tree.create' ? 'tree' : 'change'
        const confirmed = await confirmDestructive({
            title: `Discard this ${noun}?`,
            message: `"${title}" was never uploaded. Discarding deletes it from this phone.`,
            confirmLabel: 'Discard',
            cancelLabel: 'Keep it',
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
                    <ActionButton label="Try again" tone="brandOutline" shape="pill" height={48} onPress={handleRetry} disabled={busy || offline} />
                )}
                <ActionButton label="Discard" tone="brandOutline" shape="pill" height={48} onPress={handleDiscard} disabled={busy} />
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
            {entry.leafPhoto && <Image source={{ uri: fileUri(entry.leafPhoto) }} style={styles.leafPhoto} accessible accessibilityRole="image" accessibilityLabel="Leaf photo" />}

            <Text style={styles.status}>
                {suggestion
                    ? `Suggested from the leaf photo: ${VARIETY_NAMES[suggestion.variety]} `
                        + `(${Math.round(suggestion.confidence * 100)}% confidence). Confirm or correct it:`
                    : "A variety couldn't be suggested from the leaf photo. Choose it yourself:"}
            </Text>
            {suggestion?.looksLikeLeaf === false && <Text style={styles.problem}>{NOT_A_LEAF_WARNING}</Text>}

            <View style={styles.choiceRow}>
                {(['arabica', 'robusta'] as Variety[]).map((option) => {
                    const selected = variety === option
                    return (
                        <Pressable
                            key={option}
                            onPress={() => setVariety(option)}
                            style={[styles.choice, selected && styles.choiceSelected]}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                        >
                            {selected && <MaterialDesignIcons name="check" size={20} color={COLORS.rdOnPrimaryContainer} />}
                            <Text style={styles.choiceLabel}>{VARIETY_NAMES[option]}</Text>
                        </Pressable>
                    )
                })}
            </View>

            <ActionButton
                label={`Confirm ${VARIETY_NAMES[variety]} and upload`}
                icon="check"
                tone="brand"
                shape="pill"
                height={48}
                onPress={() => {
                    onConfirmed()
                    confirmTreeVariety(entry, variety)
                }}
                disabled={disabled}
            />
        </View>
    )
}
