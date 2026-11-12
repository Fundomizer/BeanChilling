import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View, Modal, Pressable, ScrollView, ScrollViewInstance, Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TextInput, Button } from 'react-native-paper';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import GetLocation, { isLocationError, LocationErrorCode } from 'react-native-get-location';
import { CoffeeTree } from '../../types/GISTypes';
import { NewTreeDraft } from '../../types/navigationTypes';
import { OtherTreeDetails } from '../../screens/farm/MapScreen';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { getAddressForCoordinates } from '../../services/gis/geocoding';
import { classifyLeaf } from '../../services/scanner/classifyLeaf';
import { ServerUnreachableError } from '../../services/apiClient';
import { choosePhoto, takePhoto } from '../../services/photos/capturePhoto';
import { checkPhotoFoliage, NOT_A_LEAF_WARNING, NOT_A_TREE_WARNING } from '../../services/photos/foliageCheck';
import PhotoSlot, { PhotoSource } from './PhotoSlot';
import { LeafAttribute } from '../../constants/leafAttributes';
import { COLORS } from '../../styles/theme';
import { formFieldStyles } from '../../styles/common/formFieldStyle';
import { addTreeSheetStyles } from '../../styles/farm/addTreeSheetStyle';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { EARLIEST_PICKER_DATE } from '../../utils/datePickerLimits';
import { confirmDestructive } from '../../utils/confirmDestructive';

export interface AddTreeSheetProps {
    visible: boolean;
    /**
     * Bumped by MapScreen only when the "Add Coffee Tree" FAB starts a
     * genuinely new tree -- the sheet resets its fields when this changes,
     * not on every `visible` flip. That matters because `visible` toggles
     * false/true again for the manual-pin round trip below, and that trip
     * must not wipe out photos/fields the farmer already entered.
     */
    sessionKey: number;
    /**
     * A message for the farmer while the sheet is open ("Tree saved. Take the
     * next tree's photo.", or why a save failed). MapScreen's Snackbar sits
     * under this Modal, so it was never seen with the sheet open (QA 2026-11-09,
     * B7).
     */
    notice?: string | null;
    /**
     * A coordinate the farmer just placed by tapping the map (the fallback
     * path -- see onRequestManualPin). A new array arrives each time the map
     * is tapped, which is what re-triggers the effect that adopts it below.
     */
    manualPin: [number, number] | null;
    /** The farmer wants to place (or adjust) the pin on the map by hand; gets the current pin, if any. */
    onRequestManualPin: (current: [number, number] | null) => void;
    /** `addNext`: keep the sheet open for the next tree once this one is saved. */
    onSave: (details: OtherTreeDetails, addNext: boolean) => void | Promise<void>;
    onCancel: () => void;
    /**
     * A tree started from a leaf scan (Scanner -> "Add as new tree"): its leaf
     * photo, variety, leaf attributes and the place the leaf photo was taken
     * fill the sheet when the session starts. Leaf attributes are only ticked
     * on the scan's result, for that leaf photo.
     */
    draft?: NewTreeDraft | null;
    /**
     * After "Save & add next": the variety and planting date of the tree just
     * saved, which the next tree on the row usually shares. Still editable.
     */
    carryOver?: Pick<OtherTreeDetails, 'coffeeType' | 'datePlanted'> | null;
}

// Phone GPS is often off by a few metres, and coffee trees stand about 1.5 to
// 2.5 m apart: past this, the pin may land on the neighbouring tree.
export const GPS_ACCURACY_WARN_M = 3;

/**
 * Kept local rather than taken from utils/dateFormatter: the sheet shows a
 * planting date as "16 Sep 2026", and the shared helper spells the month out.
 */
function formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

// A live GPS fix can take a while, especially the first one after the phone's
// been asleep -- the same timeout FarmFormScreen's "Use Current Location"
// uses, so a farmer standing in an open field isn't cut off before a real fix
// lands. It runs in the background (see handleTreePhoto below); the farmer
// isn't stuck waiting on it -- "Place pin on map" works at any time.
const LOCATION_TIMEOUT_MS = 60000;

const LOCATION_ERRORS: Record<LocationErrorCode, string> = {
    UNAUTHORIZED: "Couldn't get your location. Location permission is off in Settings.",
    UNAVAILABLE: "Couldn't get your location. Location is turned off on this phone.",
    TIMEOUT: "Couldn't get a GPS fix in time. Try again in the open, or place the pin on the map.",
    CANCELLED: 'Location request was cancelled.',
};
const UNKNOWN_LOCATION_ERROR = "Couldn't get your location.";
// Android's photo picker removes a gallery photo's GPS data before the app
// sees it, and reading the phone's location now would record where the farmer
// is standing today, not where the photo was taken.
const GALLERY_LOCATION_NOTE =
    "A photo from the gallery doesn't carry its location. Place the pin where the tree is.";

// Paper takes a component for its input adornment, not an element
function LeafIcon() {
    return <MaterialDesignIcons name={'leaf' as never} size={16} color={COLORS.mutedInk} />;
}

function CalendarIcon() {
    return (
        <MaterialDesignIcons
            name={'calendar-month-outline' as never}
            size={18}
            color={COLORS.mutedInk}
        />
    );
}

export default function AddTreeSheet({
    visible,
    sessionKey,
    manualPin,
    onRequestManualPin,
    onSave,
    onCancel,
    draft = null,
    carryOver = null,
    notice = null,
}: AddTreeSheetProps) {
    // Keeps Save Tree above the phone's navigation bar
    const bottomSpace = useBottomSafeSpace();
    // The sheet's window runs under the status bar, so a sheet allowed to grow
    // taller than the screen minus the bar puts its title on top of the clock
    // and battery. The style's 92% cap covers most phones; this covers the
    // ones whose status bar or cutout is taller than the 8% it leaves.
    const { top: statusBarHeight } = useSafeAreaInsets();
    const { height: windowHeight } = useWindowDimensions();
    const sheetMaxHeight = Math.min(windowHeight * 0.92, windowHeight - statusBarHeight - 24);
    const [coffeeType, setCoffeeType] = useState<CoffeeTree["coffeeType"]>("arabica");
    const [name, setName] = useState('');
    // No default: the tree's age is worked out from this, and only the farmer
    // knows it -- starting at today would quietly record every skipped one as
    // a new seedling. (No model estimates a tree's age from its photos.)
    const [datePlanted, setDatePlanted] = useState<Date | null>(null);
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Thesis Figure 14: adding a tree starts with a tree photo, then a leaf
    // photo the classifier suggests a variety from, which the farmer confirms
    // or corrects (the Arabica/Robusta buttons above still do the confirming
    // -- classifying a leaf just changes which one starts selected). Both
    // photos are required (Figure 14 has the tree photo starting the flow,
    // and the leaf photo is what the variety suggestion depends on).
    const [treePhotoUri, setTreePhotoUri] = useState<string | null>(null);
    const [leafPhotoUri, setLeafPhotoUri] = useState<string | null>(null);
    const [leafAttributes, setLeafAttributes] = useState<LeafAttribute[]>([]);
    const [classifying, setClassifying] = useState(false);
    const [suggestion, setSuggestion] = useState<{ variety: CoffeeTree['coffeeType']; confidence: number } | null>(null);
    // The leaf photo came from a scan, with the place it was taken: that place
    // is the tree's location, and taking the tree photo doesn't move it
    const [fromScan, setFromScan] = useState(false);
    const locationFromLeaf = useRef(false);
    // Soft warnings only: the farmer can still save (Objective 3 -- they have the final say)
    const [leafLooksWrong, setLeafLooksWrong] = useState(false);
    const [treeLooksWrong, setTreeLooksWrong] = useState(false);
    const [classifyError, setClassifyError] = useState<string | null>(null);
    // Why the camera didn't open -- refused permission, or the picker failing
    const [photoError, setPhotoError] = useState<string | null>(null);

    // Where this tree actually is. The adviser's guidance (2026-09-29): don't
    // make the farmer plot an approximate pin from memory -- read the real GPS
    // fix at the moment the tree photo is taken, which works offline (it's
    // the phone's own GPS chip, not a network lookup) and is far more precise
    // than an eyeballed tap on the map. The map tap becomes the fallback, for
    // wherever a live fix genuinely can't be had (weak signal, permission
    // off), reached via onRequestManualPin.
    const [coordinates, setCoordinates] = useState<[number, number] | null>(null);
    const [address, setAddress] = useState<string | null>(null);
    const [locatingGps, setLocatingGps] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);
    // How far off the GPS fix may be, in metres; null for a pin placed by hand
    const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
    // A manual pin (from the map) is the farmer's own correction -- a GPS fix
    // that was already in flight when they placed it must not overwrite it
    // once that fix comes back late.
    const manualOverride = useRef(false);
    // Bumped by every new tree photo, so a GPS fix or photo check that finishes
    // after the photo was replaced doesn't apply to the new one
    const treePhotoRound = useRef(0);
    // Saving uploads the photos to Dropbox first, which takes a moment -- block a second tap
    const [saving, setSaving] = useState(false);
    // Set once Save is pressed with something missing, so the reason is spelled out
    // instead of the button just not responding
    const [showMissing, setShowMissing] = useState(false);
    const scrollRef = useRef<ScrollViewInstance>(null);

    // Resets the whole form for a genuinely new tree -- see sessionKey's doc above
    useEffect(() => {
        setCoffeeType('arabica');
        setName('');
        setDatePlanted(null);
        setTreePhotoUri(null);
        setLeafPhotoUri(null);
        setLeafAttributes([]);
        setSuggestion(null);
        setLeafLooksWrong(false);
        setTreeLooksWrong(false);
        setClassifyError(null);
        setPhotoError(null);
        setShowMissing(false);
        setCoordinates(null);
        setAddress(null);
        setLocatingGps(false);
        setLocationError(null);
        setGpsAccuracy(null);
        manualOverride.current = false;
        locationFromLeaf.current = false;
        setFromScan(Boolean(draft));
        if (carryOver) {
            setCoffeeType(carryOver.coffeeType);
            setDatePlanted(carryOver.datePlanted);
        }
        if (draft) {
            setLeafPhotoUri(draft.leafPhotoUri);
            setLeafAttributes(draft.leafAttributes);
            if (draft.variety) setCoffeeType(draft.variety);
            if (draft.variety && draft.confidence !== undefined) {
                setSuggestion({ variety: draft.variety, confidence: draft.confidence });
            }
            if (draft.coordinates) {
                locationFromLeaf.current = true;
                manualOverride.current = true;
                applyCoordinates(draft.coordinates);
            }
        }
        // Back to the tree photo for the next tree; Save & add next left the
        // sheet scrolled to its buttons (QA 2026-11-09, B13)
        scrollRef.current?.scrollTo({ y: 0, animated: false });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sessionKey]);

    // Adopts a pin the farmer placed by hand on the map (onRequestManualPin's
    // round trip). A fresh array arrives on every tap, so this only fires when
    // a new pin is actually placed, not on every render.
    useEffect(() => {
        if (!manualPin) return;
        manualOverride.current = true;
        // A GPS attempt still in flight is moot now -- the farmer has taken over
        setLocatingGps(false);
        applyCoordinates(manualPin);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [manualPin]);

    function applyCoordinates(coords: [number, number], accuracy: number | null = null) {
        setCoordinates(coords);
        setGpsAccuracy(accuracy);
        setLocationError(null);
        setAddress(null);
        getAddressForCoordinates(coords)
            .then((found) => setAddress(found))
            .catch(() => { /* the raw coordinate alone is still useful */ });
    }

    async function locateAutomatically(round: number) {
        setLocationError(null);
        setLocatingGps(true);
        try {
            const location = await GetLocation.getCurrentPosition({
                enableHighAccuracy: true,
                timeout: LOCATION_TIMEOUT_MS,
            });
            // The farmer may have placed a manual pin, or swapped the photo,
            // while this fix was still in flight -- either way it's stale.
            if (manualOverride.current || round !== treePhotoRound.current) return;
            applyCoordinates([location.longitude, location.latitude], location.accuracy ?? null);
        } catch (reason) {
            if (manualOverride.current || round !== treePhotoRound.current) return;
            setLocationError(isLocationError(reason) ? LOCATION_ERRORS[reason.code] : UNKNOWN_LOCATION_ERROR);
        } finally {
            if (round === treePhotoRound.current) setLocatingGps(false);
        }
    }

    async function checkTreePhoto(uri: string, round: number) {
        const result = await checkPhotoFoliage(uri);
        if (round !== treePhotoRound.current) return;
        setTreeLooksWrong(result?.looksLikeFoliage === false);
    }

    async function handleTreePhoto(source: PhotoSource) {
        const photo = source === 'camera' ? await takePhoto() : await choosePhoto();
        if (photo.status === 'failed') {
            setPhotoError(photo.reason);
            return;
        }
        if (photo.status !== 'taken') return;

        const round = ++treePhotoRound.current;
        setPhotoError(null);
        setTreePhotoUri(photo.uri);
        setTreeLooksWrong(false);
        checkTreePhoto(photo.uri, round);

        if (source === 'gallery') {
            // A pin the farmer already placed by hand still stands; a GPS fix
            // belonged to the previous camera photo, so it goes.
            setLocatingGps(false);
            if (!manualOverride.current) {
                setCoordinates(null);
                setAddress(null);
                setLocationError(GALLERY_LOCATION_NOTE);
            }
            return;
        }

        // The leaf scan already fixed where this tree is
        if (locationFromLeaf.current) return;
        // A retake means the farmer may be standing somewhere new -- read the
        // location again, unless they've since corrected it by hand.
        manualOverride.current = false;
        locateAutomatically(round);
    }

    async function handleLeafPhoto(source: PhotoSource) {
        const photo = source === 'camera' ? await takePhoto() : await choosePhoto();
        if (photo.status === 'failed') {
            setPhotoError(photo.reason);
            return;
        }
        if (photo.status !== 'taken') return;

        setPhotoError(null);
        setLeafPhotoUri(photo.uri);
        // Attributes ticked on a scan belong to that scan's leaf photo, not this one
        if (fromScan) {
            setFromScan(false);
            setLeafAttributes([]);
        }
        setSuggestion(null);
        setLeafLooksWrong(false);
        setClassifyError(null);
        setClassifying(true);
        try {
            const result = await classifyLeaf(photo.uri);
            setSuggestion({ variety: result.variety, confidence: result.confidence });
            setLeafLooksWrong(result.plausible_leaf === false);
            setCoffeeType(result.variety);
        } catch (cause) {
            // Offline, the tree is kept on the phone and the suggestion comes
            // once it's back online, for the farmer to confirm before upload
            setClassifyError(cause instanceof ServerUnreachableError
                ? "You're offline. The variety will be suggested from this leaf once you're back online, "
                    + "and you'll confirm it before the tree uploads."
                : "Couldn't suggest a variety from this leaf. Pick it below.");
        } finally {
            setClassifying(false);
        }
    }

    async function handleSave(addNext = false) {
        // Photos and a location are all required (Figure 14, and the
        // adviser's guidance that a tree's coordinate should not be vague).
        // The button stays pressable so pressing it can say what's missing --
        // a greyed-out button gives no reason.
        if (!treePhotoUri || !leafPhotoUri || !coordinates || !datePlanted) {
            setShowMissing(true);
            scrollRef.current?.scrollTo({ y: 0, animated: true });
            return;
        }

        setSaving(true);
        try {
            await onSave({
                coffeeType,
                name: name.trim(),
                datePlanted,
                coordinates,
                address: address ?? undefined,
                treePhotoUri: treePhotoUri ?? undefined,
                leafPhotoUri: leafPhotoUri ?? undefined,
                leafAttributes,
            }, addNext);
        } finally {
            setSaving(false);
        }
    }

    const missingList = [
        !treePhotoUri && 'tree photo',
        !leafPhotoUri && 'leaf photo',
        !coordinates && 'location',
        !datePlanted && 'date planted',
    ].filter(Boolean) as string[];

    // Photos, a pin, a name or a date are work the farmer would lose: ask
    // first, the way the app does before any other discard (QA C-list, "Add
    // tree discards work without asking").
    async function handleClose() {
        const hasWork = Boolean(treePhotoUri || leafPhotoUri || name.trim() || (coordinates && !locationFromLeaf.current && manualOverride.current) || (datePlanted && !carryOver));
        if (hasWork) {
            const discard = await confirmDestructive({
                title: 'Discard this tree?',
                message: "The photos and details you added won't be saved.",
                confirmLabel: 'Discard',
                cancelLabel: 'Keep editing',
            });
            if (!discard) return;
        }
        onCancel();
    }

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={handleClose}
        >
            <View style={addTreeSheetStyles.backdrop}>
                <Pressable style={addTreeSheetStyles.backdropTouchable} onPress={handleClose} accessible={false} importantForAccessibility="no" />

                <View style={[addTreeSheetStyles.sheet, { paddingBottom: addTreeSheetStyles.sheet.paddingBottom + bottomSpace, maxHeight: sheetMaxHeight }]}>
                    <View style={addTreeSheetStyles.dragHandle} />

                    {/* Header */}
                    <View style={addTreeSheetStyles.headerRow}>
                        <Text style={addTreeSheetStyles.title}>Add tree</Text>
                        <Pressable
                            onPress={handleClose}
                            style={addTreeSheetStyles.closeButton}
                            // Named, and 48dp to the finger (QA 2026-11-09, U2/U5)
                            accessibilityRole="button"
                            accessibilityLabel="Close"
                            hitSlop={9}
                        >
                            <MaterialDesignIcons name={'close' as never} size={18} color={COLORS.mutedInk} />
                        </Pressable>
                    </View>

                    <View style={addTreeSheetStyles.divider} />

                    {/* The fields scroll; the header above and Save below stay put, so on a
                        shorter phone the sheet never grows past the screen and Save is
                        always reachable */}
                    <ScrollView
                        ref={scrollRef}
                        style={addTreeSheetStyles.scroll}
                        contentContainerStyle={addTreeSheetStyles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Tree Photo -- required: thesis Figure 14 has adding a tree
                            start with photographing the tree itself, before the leaf
                            photo step. Taking it is also what reads this tree's GPS
                            location, below. */}
                        
                        <Text style={addTreeSheetStyles.label}>Tree photo<Text style={formFieldStyles.requiredMark}>{'  Required'}</Text></Text>
                        <PhotoSlot uri={treePhotoUri} subject="tree" onPick={handleTreePhoto} invalid={showMissing && !treePhotoUri} />
                        {treeLooksWrong && (
                            <Text style={addTreeSheetStyles.errorText}>{NOT_A_TREE_WARNING}</Text>
                        )}

                        {/* Location -- read automatically from the phone's GPS the
                            moment the tree photo is taken, so the farmer doesn't have
                            to plot an approximate pin by eye. "Adjust on map" is always
                            available: for whenever a fix can't be had, or to nudge it. */}
                        <Text style={addTreeSheetStyles.label}>Location<Text style={formFieldStyles.requiredMark}>{'  Required'}</Text></Text>
                        <View style={[addTreeSheetStyles.coordBox, showMissing && !coordinates && addTreeSheetStyles.coordBoxInvalid]}>
                            {locatingGps && (
                                <View style={addTreeSheetStyles.suggestionRow}>
                                    <ActivityIndicator size="small" color={COLORS.mutedInk} />
                                    <Text style={addTreeSheetStyles.suggestionText}>Getting your location…</Text>
                                </View>
                            )}
                            {!locatingGps && coordinates && (
                                <View style={addTreeSheetStyles.coordRow}>
                                    {/* Max: the figures and place name take the room left over and
                                        wrap, so a long address never pushes Adjust past the edge */}
                                    <View style={addTreeSheetStyles.coordGrow}>
                                        <Text style={addTreeSheetStyles.coordText}>{formatCoordinates(coordinates)}</Text>
                                        {address && <Text style={addTreeSheetStyles.coordAddressText}>{address}</Text>}
                                    </View>
                                    <Pressable onPress={() => onRequestManualPin(coordinates)} accessibilityRole="button" accessibilityLabel="Adjust the tree's location on the map" style={addTreeSheetStyles.coordLink} hitSlop={{ top: 14, bottom: 14, left: 8, right: 8 }}>
                                        <Text style={addTreeSheetStyles.linkText}>Adjust</Text>
                                    </Pressable>
                                </View>
                            )}
                            {!locatingGps && !coordinates && (
                                <View style={addTreeSheetStyles.coordRow}>
                                    <Text style={[addTreeSheetStyles.coordAddressText, addTreeSheetStyles.coordGrow]}>
                                        {locationError ?? 'Take the tree photo to record its location.'}
                                    </Text>
                                    <Pressable onPress={() => onRequestManualPin(coordinates)} accessibilityRole="button" accessibilityLabel="Place the tree's pin on the map by hand" style={addTreeSheetStyles.coordLink} hitSlop={{ top: 14, bottom: 14, left: 8, right: 8 }}>
                                        <Text style={addTreeSheetStyles.linkText}>Place pin on map</Text>
                                    </Pressable>
                                </View>
                            )}
                        </View>

                        {coordinates && gpsAccuracy !== null && gpsAccuracy > GPS_ACCURACY_WARN_M && (
                            <Text style={addTreeSheetStyles.warningText}>
                                {`GPS is ±${Math.round(gpsAccuracy)} m here. Tap Adjust and put the pin on this exact tree.`}
                            </Text>
                        )}

                        {locationFromLeaf.current && coordinates && (
                            <Text style={addTreeSheetStyles.hintText}>
                                Set from where you took the leaf photo. You can move the pin later in Edit tree.
                            </Text>
                        )}

                        {/* Leaf photo -- required: drives the CNN variety suggestion below */}
                        <Text style={addTreeSheetStyles.label}>Leaf photo<Text style={formFieldStyles.requiredMark}>{'  Required'}</Text></Text>
                        <PhotoSlot
                            uri={leafPhotoUri}
                            subject="leaf"
                            onPick={handleLeafPhoto}
                            disabled={classifying}
                            invalid={showMissing && !leafPhotoUri}
                        />

                        {photoError && (
                            <Text style={addTreeSheetStyles.errorText}>{photoError}</Text>
                        )}

                        {classifying && (
                            <View style={addTreeSheetStyles.suggestionRow}>
                                <ActivityIndicator size="small" color={COLORS.mutedInk} />
                                <Text style={addTreeSheetStyles.suggestionText}>Suggesting a variety…</Text>
                            </View>
                        )}
                        {suggestion && !classifying && (
                            <Text style={addTreeSheetStyles.suggestionText}>
                                Suggested: {suggestion.variety === 'arabica' ? 'Arabica' : 'Robusta'}
                                {` (${Math.round(suggestion.confidence * 100)}% confidence). `}
                                {fromScan ? 'Leaf attributes are saved with this leaf scan. ' : ''}
                                Confirm or correct the variety below.
                            </Text>
                        )}
                        {leafLooksWrong && !classifying && (
                            <Text style={addTreeSheetStyles.errorText}>{NOT_A_LEAF_WARNING}</Text>
                        )}
                        {classifyError && (
                            <Text style={addTreeSheetStyles.errorText}>{classifyError}</Text>
                        )}

                        {/* Coffee Type */}
                        <Text style={addTreeSheetStyles.label}>Variety<Text style={formFieldStyles.requiredMark}>{'  Required'}</Text></Text>
                        <View style={addTreeSheetStyles.typeRow}>
                            <Pressable
                                onPress={() => setCoffeeType('arabica')}
                                // TalkBack hears which one is chosen (QA 2026-11-09, U3)
                                accessibilityRole="radio"
                                accessibilityState={{ checked: coffeeType === 'arabica' }}
                                accessibilityLabel="Arabica"
                                style={[
                                    addTreeSheetStyles.typeButton,
                                    coffeeType === 'arabica'
                                        ? addTreeSheetStyles.typeButtonArabicaSelected
                                        : addTreeSheetStyles.typeButtonUnselected,
                                ]}
                            >
                                <Text
                                    style={
                                        coffeeType === 'arabica'
                                            ? addTreeSheetStyles.typeLabelSelected
                                            : addTreeSheetStyles.typeLabelUnselected
                                    }
                                >
                                    Arabica
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={() => setCoffeeType('robusta')}
                                // TalkBack hears which one is chosen (QA 2026-11-09, U3)
                                accessibilityRole="radio"
                                accessibilityState={{ checked: coffeeType === 'robusta' }}
                                accessibilityLabel="Robusta"
                                style={[
                                    addTreeSheetStyles.typeButton,
                                    coffeeType === 'robusta'
                                        ? addTreeSheetStyles.typeButtonRobustaSelected
                                        : addTreeSheetStyles.typeButtonUnselected,
                                ]}
                            >
                                <Text
                                    style={
                                        coffeeType === 'robusta'
                                            ? addTreeSheetStyles.typeLabelSelected
                                            : addTreeSheetStyles.typeLabelUnselected
                                    }
                                >
                                    Robusta
                                </Text>
                            </Pressable>
                        </View>

                        {/*
                            Tree Name. Left hand-rolled rather than moved onto FormField:
                            that component's label is a plain string and cannot carry the
                            two-tone "Tree Name (optional)" treatment, and its input has
                            no slot for the leading leaf glyph.
                        */}
                        <Text style={addTreeSheetStyles.label}>
                            Tree name<Text style={formFieldStyles.requiredMark}>{'  Optional'}</Text>
                        </Text>
                        <TextInput
                            mode="outlined"
                            value={name}
                            onChangeText={setName}
                            placeholder="For example Mother tree"
                            accessibilityLabel="Tree name, optional"
                            maxLength={255}
                            left={<TextInput.Icon icon={LeafIcon} accessible={false} importantForAccessibility="no-hide-descendants" />}
                            style={addTreeSheetStyles.input}
                            outlineStyle={addTreeSheetStyles.inputOutline}
                        />

                        {/* Date Planted */}
                        <Text style={addTreeSheetStyles.label}>Date planted<Text style={formFieldStyles.requiredMark}>{'  Required'}</Text></Text>
                        <Pressable
                            onPress={() => setShowDatePicker(true)}
                            style={[addTreeSheetStyles.dateBox, showMissing && !datePlanted && addTreeSheetStyles.coordBoxInvalid]}
                            accessibilityRole="button"
                            accessibilityLabel="Choose the date the tree was planted"
                        >
                            <Text style={datePlanted ? addTreeSheetStyles.dateText : addTreeSheetStyles.datePlaceholder}>
                                {datePlanted ? formatDate(datePlanted) : 'When was it planted?'}
                            </Text>
                            <CalendarIcon />
                        </Pressable>
                        

                        {showDatePicker && (
                            <DateTimePicker
                                value={datePlanted ?? new Date()}
                                mode="date"
                                display="default"
                                minimumDate={EARLIEST_PICKER_DATE}
                                maximumDate={new Date()}
                                onValueChange={(_event, selectedDate) => {
                                    setShowDatePicker(false);
                                    setDatePlanted(selectedDate);
                                }}
                                onDismiss={() => setShowDatePicker(false)}
                            />
                        )}
                    </ScrollView>

                    <View style={addTreeSheetStyles.footer}>
                        {notice && !classifying && (
                            <Text
                                style={addTreeSheetStyles.noticeText}
                                accessibilityRole="alert"
                                accessibilityLiveRegion="polite"
                            >
                                {notice}
                            </Text>
                        )}
                        {classifying && (
                            <Text style={addTreeSheetStyles.waitingText}>
                                Checking the leaf photo -- Save is ready in a moment.
                            </Text>
                        )}
                        {showMissing && missingList.length > 0 && !classifying && (
                            <Text style={addTreeSheetStyles.errorText}>
                                {`Add the ${missingList.join(' and the ')} before saving.`}
                            </Text>
                        )}

                        {/* Paper's Button carries the contained fill, ripple and label
                            styling this needs; react-native's Button has none of them */}
                        <Button
                            mode="contained"
                            onPress={() => handleSave()}
                            // Only while something is in flight. Missing fields don't
                            // disable it: pressing says what's missing instead.
                            disabled={classifying || saving}
                            loading={saving}
                            style={[addTreeSheetStyles.saveButton, (classifying || saving) && addTreeSheetStyles.saveButtonDisabled]}
                            contentStyle={addTreeSheetStyles.saveButtonContent}
                            labelStyle={addTreeSheetStyles.saveButtonLabel}
                        >
                            Save tree
                        </Button>
                        {/* Walking a row of trees: save this one and start the next
                            with the same variety and planting date */}
                        <Button
                            mode="outlined"
                            onPress={() => handleSave(true)}
                            disabled={classifying || saving}
                            style={addTreeSheetStyles.nextButton}
                            contentStyle={addTreeSheetStyles.saveButtonContent}
                            labelStyle={addTreeSheetStyles.nextButtonLabel}
                        >
                            Save & add next
                        </Button>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
