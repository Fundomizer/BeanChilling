import DateTimePicker from '@react-native-community/datetimepicker';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import ActionButton from '../../components/common/ActionButton';
import FormField from '../../components/common/FormField';
import FormScreen from '../../components/common/FormScreen';
import VarietyButtons from '../../components/farm/VarietyButtons';
import DateWheelPicker from '../../components/common/DateWheelPicker';
import AppTextInput from '../../components/wrappers/AppTextInput';
import LeafAttributeChecklist from '../../components/farm/LeafAttributeChecklist';
import TreeTraitsFields from '../../components/farm/TreeTraitsFields';
import { useEditableRecord } from '../../hooks/useEditableRecord';
import { saveTreeEdit } from '../../services/gis/getCoffeeMarkers';
import { choosePhoto, takePhoto } from '../../services/photos/capturePhoto';
import { checkPhotoFoliage, NOT_A_LEAF_WARNING, NOT_A_TREE_WARNING } from '../../services/photos/foliageCheck';
import { PhotoSource } from '../../components/farm/PhotoSlot';
import { PhotoKind, photoSource } from '../../services/photos/photoStorage';
import { classifyLeaf } from '../../services/scanner/classifyLeaf';
import { ServerUnreachableError } from '../../services/apiClient';
import { treeFormStyles } from '../../styles/farm/treeFormStyle';
import { COLORS } from '../../styles/theme';
import { CoffeeTree } from '../../types/GISTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { formatDate } from '../../utils/dateFormatter';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { getAddressForCoordinates } from '../../services/gis/geocoding';
import { treeIdLabel } from '../../utils/treeDisplayId';
import { EARLIEST_PICKER_DATE } from '../../utils/datePickerLimits';

const VARIETY_NAMES: Record<CoffeeTree['coffeeType'], string> = { arabica: 'Arabica', robusta: 'Robusta' }

type TreeFormRoute = RouteProp<RootStackParams, 'TreeForm'>;
type TreeFormNav = StackNavigationProp<RootStackParams, 'TreeForm'>;

type Suggestion = {
    variety: CoffeeTree['coffeeType']
    confidence: number
    changedFrom?: CoffeeTree['coffeeType']
    looksLikeLeaf?: boolean
}

/**
 * Edits a tree that is already documented (thesis Figure 15: "editing
 * information, saving changes, retaking photos, and deleting the plant").
 *
 * The record arrives through navigation rather than being fetched: the map
 * and the details screen already hold it.
 *
 * A retaken photo is a draft until Save: it's shown as the new photo with an
 * Undo, and only uploaded to Dropbox when the edit is saved, so backing out of
 * the form leaves the tree exactly as it was.
 */
export default function TreeFormScreen() {

    const navigation = useNavigation<TreeFormNav>()
    const { tree, pickedCoordinates } = useRoute<TreeFormRoute>().params

    // Local photo files taken on this screen, not yet uploaded
    const [retaken, setRetaken] = useState<Partial<Record<PhotoKind, string>>>({})
    const [photoError, setPhotoError] = useState<string | null>(null)
    const [classifying, setClassifying] = useState(false)
    const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
    const [classifyError, setClassifyError] = useState<string | null>(null)
    // Soft warning from the on-phone check of a retaken tree photo
    const [treeLooksWrong, setTreeLooksWrong] = useState(false)
    const latestTreeRetake = useRef<string | null>(null)
    // The tree as the details screen should show it next: as the server saved
    // it (its photo URLs change with a retake), or -- saved offline -- the
    // edit itself, marked as waiting to upload
    const saved = useRef<CoffeeTree | null>(null)

    const load = useCallback(() => Promise.resolve(tree), [tree])
    const save = useCallback(async (value: CoffeeTree) => {
        const result = await saveTreeEdit(value, retaken)
        saved.current = result.outcome === 'saved'
            ? result.tree
            : { ...value, syncState: 'pending', localTreePhoto: retaken.tree, localLeafPhoto: retaken.leaf }
    }, [retaken])

    const { data, error, saving, saveFailure, change, save: commit } = useEditableRecord<CoffeeTree>({
        load,
        save,
        loadError: "Couldn't open this tree",
        saveError: "Couldn't save this tree. Try again.",
    })

    const [showDatePicker, setShowDatePicker] = useState(false)
    const [showDocumentedPicker, setShowDocumentedPicker] = useState(false)

    // Back from Pick location ("Move pin"): the tree moves there, and its
    // address follows if one can be found
    useEffect(() => {
        if (!pickedCoordinates) return
        change('coordinates', pickedCoordinates)
        // The old address belonged to the old spot
        change('address', null)
        getAddressForCoordinates(pickedCoordinates)
            .then((address) => { if (address) change('address', address) })
            .catch(() => { /* the coordinates alone are still the tree's place */ })
    }, [pickedCoordinates, change])

    async function handleRetake(kind: PhotoKind, source: PhotoSource) {
        const photo = source === 'camera' ? await takePhoto() : await choosePhoto()
        if (photo.status === 'failed') {
            setPhotoError(photo.reason)
            return
        }
        if (photo.status !== 'taken') return

        setPhotoError(null)
        setRetaken((current) => ({ ...current, [kind]: photo.uri }))
        if (kind === 'leaf') suggestVariety(photo.uri)
        if (kind === 'tree') checkTreePhoto(photo.uri)
    }

    async function checkTreePhoto(uri: string) {
        latestTreeRetake.current = uri
        setTreeLooksWrong(false)
        const result = await checkPhotoFoliage(uri)
        // A later retake (or an Undo) has replaced this photo since
        if (latestTreeRetake.current !== uri) return
        setTreeLooksWrong(result?.looksLikeFoliage === false)
    }

    /**
     * The same confirm-or-correct step as adding a tree (Objective 3): a new
     * leaf photo pre-selects the classifier's variety, and the pills below
     * stay the farmer's to change. When that differs from the variety already
     * saved it says so, rather than quietly flipping it.
     */
    async function suggestVariety(leafUri: string) {
        setSuggestion(null)
        setClassifyError(null)
        setClassifying(true)
        try {
            const result = await classifyLeaf(leafUri)
            const current = data?.coffeeType
            setSuggestion({
                variety: result.variety,
                confidence: result.confidence,
                changedFrom: current && current !== result.variety ? current : undefined,
                looksLikeLeaf: result.plausible_leaf,
            })
            change('coffeeType', result.variety)
        } catch (cause) {
            setClassifyError(cause instanceof ServerUnreachableError
                ? "You're offline, so there's no suggestion for this leaf. Check the coffee type below yourself."
                : "Couldn't suggest a variety from this leaf. Pick it below.")
        } finally {
            setClassifying(false)
        }
    }

    function handleUndoRetake(kind: PhotoKind) {
        setRetaken((current) => ({ ...current, [kind]: undefined }))
        if (kind === 'tree') {
            latestTreeRetake.current = null
            setTreeLooksWrong(false)
        }
        if (kind === 'leaf') {
            // The variety goes back to what it was before this leaf suggested one
            if (suggestion?.changedFrom) change('coffeeType', suggestion.changedFrom)
            setSuggestion(null)
            setClassifyError(null)
        }
    }

    async function handleSave() {
        if (!data) return

        // The details screen holds the tree as a route param, so it has to be
        // handed the saved copy - there is no refetch to pick it up.
        if (await commit()) {
            navigation.popTo('TreeDetails', { tree: saved.current ?? data }, { merge: true })
        }
    }

    return (
        <FormScreen
            title="Edit tree"
            onBack={() => navigation.goBack()}
            error={error}
            saveError={saveFailure}
            hasData={Boolean(data)}
            actions={
                <ActionButton
                    label="Save changes"
                    icon="check"
                    tone="brand"
                    shape="pill"
                    height={56}
                    onPress={handleSave}
                    loading={saving}
                    disabled={classifying}
                />
            }
        >
            <FormField
                label="Tree ID"
                helper="Set by the farm; the QR tag uses it."
            >
                <View style={treeFormStyles.readOnlyField}>
                    <Text style={treeFormStyles.readOnlyId}>{treeIdLabel(tree) ?? '—'}</Text>
                </View>
            </FormField>

            {/* First, not below the photos: users pressing Edit couldn't find it
                (user feedback, Nov 11) */}
            <FormField label="Variety" required>
                <VarietyButtons value={data?.coffeeType} onChange={(value) => change('coffeeType', value)} />
            </FormField>

            <FormField label="Tree name">
                <AppTextInput
                    value={data?.name ?? ''}
                    onChangeText={(text) => change('name', text)}
                    placeholder={treeIdLabel(tree) ?? 'For example Mother tree'}
                    mode="flat"
                />
            </FormField>

            <FormField label="Tree photo">
                <PhotoRetake
                    savedUrl={tree.treePhotoUrl}
                    newUri={retaken.tree}
                    icon="tree-outline"
                    onRetake={(source) => handleRetake('tree', source)}
                    onUndo={() => handleUndoRetake('tree')}
                    disabled={saving}
                />
                {treeLooksWrong && retaken.tree && <Text style={treeFormStyles.errorText}>{NOT_A_TREE_WARNING}</Text>}
            </FormField>

            <FormField label="Leaf photo">
                <PhotoRetake
                    savedUrl={tree.leafPhotoUrl}
                    newUri={retaken.leaf}
                    icon="leaf"
                    onRetake={(source) => handleRetake('leaf', source)}
                    onUndo={() => handleUndoRetake('leaf')}
                    disabled={saving || classifying}
                />
                {classifying && (
                    <View style={treeFormStyles.suggestionRow}>
                        <ActivityIndicator size="small" color={COLORS.rdTextSecondary} />
                        <Text style={treeFormStyles.suggestionText}>Suggesting a variety from the new leaf…</Text>
                    </View>
                )}
                {suggestion && !classifying && (
                    <Text style={treeFormStyles.suggestionText}>
                        Suggested: {VARIETY_NAMES[suggestion.variety]} ({Math.round(suggestion.confidence * 100)}%
                        confidence)
                        {suggestion.changedFrom ? `, changed from ${VARIETY_NAMES[suggestion.changedFrom]}` : ''}.
                        Confirm or correct the variety below.
                    </Text>
                )}
                {suggestion?.looksLikeLeaf === false && !classifying && (
                    <Text style={treeFormStyles.errorText}>{NOT_A_LEAF_WARNING}</Text>
                )}
                {classifyError && <Text style={treeFormStyles.errorText}>{classifyError}</Text>}
            </FormField>

            {photoError && <Text style={treeFormStyles.errorText}>{photoError}</Text>}

            <FormField label="Leaf photo attributes">
                <LeafAttributeChecklist
                    selected={data?.leafAttributes ?? []}
                    onChange={(value) => change('leafAttributes', value)}
                    disabled={saving}
                />
            </FormField>

            <FormField
                label="Location"
                helper={data?.address ?? undefined}
            >
                <View style={treeFormStyles.locationRow}>
                    <Text style={treeFormStyles.locationValue}>{formatCoordinates(data?.coordinates)}</Text>
                    <Pressable
                        onPress={() => navigation.navigate('ChooseLocation', {
                            farmId: String(tree.farmId),
                            coordinates: data?.coordinates,
                            returnTo: 'TreeForm',
                        })}
                        accessibilityRole="button"
                        hitSlop={12}
                    >
                        <Text style={treeFormStyles.moveLink}>Move pin</Text>
                    </Pressable>
                </View>
            </FormField>

            <FormField label="Date planted" helper="Optional. Leave blank if nobody knows it.">
                <Pressable
                    style={treeFormStyles.dateField}
                    onPress={() => setShowDatePicker(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Change date planted"
                >
                    <Text style={treeFormStyles.dateText}>
                        {data?.datePlanted ? formatDate(data.datePlanted) : 'Not known'}
                    </Text>
                </Pressable>
                {data?.datePlanted && (
                    <Pressable onPress={() => change('datePlanted', null)} accessibilityRole="button" hitSlop={8}>
                        <Text style={treeFormStyles.moveLink}>Clear date</Text>
                    </Pressable>
                )}
                <DateWheelPicker
                    visible={showDatePicker}
                    title="When was it planted?"
                    mode="day"
                    value={data?.datePlanted
                        ? { year: data.datePlanted.getFullYear(), month: data.datePlanted.getMonth(), day: data.datePlanted.getDate() }
                        : null}
                    onCancel={() => setShowDatePicker(false)}
                    onConfirm={(picked) => {
                        setShowDatePicker(false)
                        change('datePlanted', new Date(picked.year, picked.month, picked.day))
                    }}
                />
            </FormField>

            {data && <TreeTraitsFields traits={data} onChange={(key, value) => change(key, value as CoffeeTree[typeof key])} />}

            {/* Paper 2.3: set automatically, "can be corrected manually if wrong" */}
            <FormField label="Date documented">
                <Pressable
                    style={treeFormStyles.dateField}
                    onPress={() => setShowDocumentedPicker(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Change date documented"
                >
                    <Text style={treeFormStyles.dateText}>
                        {formatDate((data ?? tree).dateDocumented)}
                    </Text>
                </Pressable>

                {showDocumentedPicker && data && (
                    <DateTimePicker
                        value={data.dateDocumented}
                        mode="date"
                        minimumDate={data.datePlanted ?? EARLIEST_PICKER_DATE}
                        maximumDate={new Date()}
                        onChange={(_, picked) => {
                            setShowDocumentedPicker(false)
                            if (picked) change('dateDocumented', picked)
                        }}
                    />
                )}
            </FormField>
        </FormScreen>
    )
}

type PhotoRetakeProps = {
    /** The photo already saved with the tree (relative API URL), if any. */
    savedUrl?: string | null
    /** A photo taken on this screen that will replace it on Save. */
    newUri?: string
    icon: string
    onRetake: (source: PhotoSource) => void
    onUndo: () => void
    disabled?: boolean
}

/**
 * One photo slot: what's saved now (or the new one about to replace it), and
 * a labelled button to retake it. Retaking is spelled out as a button rather
 * than left to tapping the picture, which nothing about a photo suggests.
 */
function PhotoRetake({ savedUrl, newUri, icon, onRetake, onUndo, disabled = false }: PhotoRetakeProps) {
    const saved = photoSource(savedUrl)
    const [savedFailed, setSavedFailed] = useState(false)
    const source = newUri ? { uri: newUri } : saved && !savedFailed ? saved : undefined

    return (
        <View>
            <View style={treeFormStyles.photoBox}>
                {source ? (
                    <Image source={source} style={treeFormStyles.photo} onError={() => !newUri && setSavedFailed(true)} accessible accessibilityRole="image" accessibilityLabel={newUri ? 'New photo' : 'Saved photo'} />
                ) : (
                    <>
                        <MaterialDesignIcons name={icon as never} size={24} color={COLORS.rdTextSecondary} />
                        <Text style={treeFormStyles.photoEmptyLabel}>
                            {saved ? "Couldn't load the photo" : 'No photo yet'}
                        </Text>
                    </>
                )}
                {newUri && (
                    <View style={treeFormStyles.newBadge}>
                        <Text style={treeFormStyles.newBadgeLabel}>New photo</Text>
                    </View>
                )}
            </View>

            {newUri && <Text style={treeFormStyles.photoHint}>Saved when you tap Save changes.</Text>}

            <View style={treeFormStyles.photoActions}>
                <Pressable
                    onPress={() => onRetake('camera')}
                    disabled={disabled}
                    style={[treeFormStyles.photoButton, disabled && treeFormStyles.photoButtonDisabled]}
                    accessibilityRole="button"
                >
                    <MaterialDesignIcons name={'camera-outline' as never} size={18} color={COLORS.rdOnPrimaryContainer} />
                    <Text style={treeFormStyles.photoButtonLabel}>
                        {newUri ? 'Retake photo' : saved ? 'Retake photo' : 'Take photo'}
                    </Text>
                </Pressable>
                {/* Figure 16 offers uploading an existing picture as well as the camera */}
                <Pressable
                    onPress={() => onRetake('gallery')}
                    disabled={disabled}
                    style={[treeFormStyles.photoButton, disabled && treeFormStyles.photoButtonDisabled]}
                    accessibilityRole="button"
                    accessibilityLabel="Choose a photo from the gallery"
                >
                    <MaterialDesignIcons name={'image-outline' as never} size={18} color={COLORS.rdOnPrimaryContainer} />
                    <Text style={treeFormStyles.photoButtonLabel}>Gallery</Text>
                </Pressable>
            </View>
            {newUri && (
                <View style={treeFormStyles.photoActions}>
                    <Pressable
                        onPress={onUndo}
                        disabled={disabled}
                        style={[treeFormStyles.photoButton, disabled && treeFormStyles.photoButtonDisabled]}
                        accessibilityRole="button"
                    >
                        <MaterialDesignIcons name={'undo' as never} size={18} color={COLORS.rdOnPrimaryContainer} />
                        <Text style={treeFormStyles.undoLabel}>{saved ? 'Keep the old photo' : 'Remove'}</Text>
                    </Pressable>
                </View>
            )}
        </View>
    )
}
