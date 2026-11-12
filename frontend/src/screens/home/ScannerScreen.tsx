import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import GetLocation from 'react-native-get-location';
import ScreenHeader from '../../components/common/ScreenHeader';
import ActionButton from '../../components/common/ActionButton';
import ActionBar from '../../components/common/ActionBar';
import InAppCamera from '../../components/camera/InAppCamera';
import LeafAttributeChecklist from '../../components/farm/LeafAttributeChecklist';
import { COLORS } from '../../styles/theme';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { scannerScreenStyles as styles } from '../../styles/home/scannerScreenStyle';
import { useLeafScanner } from '../../hooks/useLeafScanner';
import { choosePhoto, hasCameraPermission, requestCameraAccess } from '../../services/photos/capturePhoto';
import { getFarms } from '../../services/farms/getFarms';
import { getCoffeeTreeById } from '../../services/gis/getCoffeeMarkers';
import { parseTreeCode } from '../../services/qr/treeCode';
import { decodeQrFromBase64 } from '../../services/qr/decodeQrImage';
import { readFile } from '@dr.pogodin/react-native-fs';
import { LeafAttribute } from '../../constants/leafAttributes';
import { LeafClassification } from '../../types/ScannerTypes';
import { HomeTabParams, RootStackParams } from '../../types/navigationTypes';
import { describeApiError } from '../../utils/apiErrorMessage';
import { ApiError } from '../../services/apiClient';
import { nearestTo } from '../../utils/pinHitTest';

/** The model must be at least this sure before a variety is suggested (selected for the owner). */
export const SUGGEST_THRESHOLD = 0.8;

/**
 * The server answers "is it a coffee leaf?" and "which variety?" in one reply,
 * but the design shows them as two steps; step 2 shows as running this long
 * after step 1 is ticked, so the order reads the way the model works.
 */
export const VARIETY_STEP_MS = 700;

type Variety = LeafClassification['variety'];
type Fix = { coordinates: [number, number]; accuracy: number };

const NAME: Record<Variety, string> = { arabica: 'Arabica', robusta: 'Robusta' };
const OTHER: Record<Variety, Variety> = { arabica: 'robusta', robusta: 'arabica' };

/** "16.4020°N, 120.5990°E · ±6 m" for the camera's location chip. */
function fixLabel(fix: Fix): string {
    const [lng, lat] = fix.coordinates;
    return `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(4)}°${lng >= 0 ? 'E' : 'W'}`
        + ` · ±${Math.round(fix.accuracy)} m`;
}

/**
 * The owner's scanner (Figma "Scanner"): one camera for coffee leaves and tree
 * QR tags. A tag in view opens that tree; a leaf photo is checked by the
 * model, which only suggests a variety at 80% or more. The owner confirms or
 * corrects it, ticks what they see on this leaf, and adds the tree: the
 * farm's map opens with the Add coffee tree sheet filled in from this scan,
 * at the place the leaf photo was taken.
 */
export default function ScannerScreen() {
    const navigation = useNavigation<BottomTabNavigationProp<HomeTabParams, 'Scanner'>>();
    // TreeDetails and the map live on the root stack, above these tabs
    const rootNavigation = useNavigation<StackNavigationProp<RootStackParams>>();
    // One tag keeps firing while it's in frame; this lets only the first lookup through
    const lookingUpTag = useRef(false);
    const [showModelDetails, setShowModelDetails] = useState(false);
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [photoFix, setPhotoFix] = useState<Fix | null>(null);
    const [selectedVariety, setSelectedVariety] = useState<Variety | null>(null);
    const [leafAttributes, setLeafAttributes] = useState<LeafAttribute[]>([]);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [addError, setAddError] = useState<string | null>(null);
    const [fix, setFix] = useState<Fix | null>(null);
    const [cameraAccess, setCameraAccess] = useState<'checking' | 'granted' | 'denied' | 'blocked'>('checking');
    // Tabs stay mounted, so the camera only runs while this tab is the one on screen
    const isFocused = useIsFocused();
    const { scan, reset, submitting, error, result } = useLeafScanner();
    const capturing = !photoUri;
    // False while step 2 of "Checking the photo..." is still shown (see VARIETY_STEP_MS)
    const [revealed, setRevealed] = useState(true);
    useEffect(() => {
        if (!result || !photoUri) return;
        // Not a leaf: there is no step 2
        if (result.plausible_leaf === false) {
            setRevealed(true);
            return;
        }
        setRevealed(false);
        const timer = setTimeout(() => setRevealed(true), VARIETY_STEP_MS);
        return () => clearTimeout(timer);
    }, [result, photoUri]);
    const checking = submitting || (Boolean(result) && !revealed);

    // The camera is full screen: no bottom bar while it is open (Figma "Scanner · Capture")
    useEffect(() => {
        navigation.setOptions({ tabBarStyle: capturing && isFocused ? { display: 'none' } : undefined });
    }, [navigation, capturing, isFocused]);

    useEffect(() => {
        // Only a sure answer is preselected; below the threshold the owner chooses
        if (result && photoUri) {
            setSelectedVariety(result.confidence >= SUGGEST_THRESHOLD && result.plausible_leaf !== false ? result.variety : null);
        }
    }, [result, photoUri]);

    useEffect(() => {
        if (isFocused && cameraAccess === 'checking') askForCamera();
    }, [isFocused, cameraAccess]);

    // Once blocked, only Settings can turn the camera back on, so check on returning from there.
    useEffect(() => {
        if (cameraAccess !== 'blocked') return;
        const subscription = AppState.addEventListener('change', async (state) => {
            if (state === 'active' && (await hasCameraPermission())) {
                setPhotoError(null);
                setCameraAccess('granted');
            }
        });
        return () => subscription.remove();
    }, [cameraAccess]);

    // Where the phone is while the camera is open: shown on the camera, and
    // kept with a photo taken here so the new tree goes where its leaf is
    useFocusEffect(useCallback(() => {
        if (!capturing) return;
        let active = true;
        GetLocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 60000 })
            .then((location) => {
                if (active) setFix({ coordinates: [location.longitude, location.latitude], accuracy: location.accuracy });
            })
            .catch(() => { /* no fix: the tree's pin is placed on the map instead */ });
        return () => { active = false; };
    }, [capturing]));

    async function askForCamera() {
        const access = await requestCameraAccess();
        setPhotoError(access.status === 'granted' ? null : access.reason);
        setCameraAccess(access.status);
    }

    function scanPhoto(uri: string, takenAt: Fix | null) {
        setPhotoError(null);
        setAddError(null);
        setPhotoUri(uri);
        setPhotoFix(takenAt);
        setSelectedVariety(null);
        setLeafAttributes([]);
        setShowModelDetails(false);
        reset();
        scan(uri);
    }

    async function pickFromGallery() {
        setPhotoError(null); // a notice from the last picture would otherwise outlive it
        const photo = await choosePhoto();
        if (photo.status === 'failed') {
            setPhotoError(photo.reason);
            return;
        }
        if (photo.status !== 'taken') return;
        // A picture of a QR tag opens that tree, as the live camera would; only
        // a picture with no code in it goes to the leaf classifier
        try {
            const code = decodeQrFromBase64(await readFile(photo.uri.replace(/^file:\/\//, ''), 'base64'));
            if (code.status === 'found') {
                if (parseTreeCode(code.value)) {
                    await openTagged(code.value);
                } else {
                    setPhotoError('That QR code is not a BeanChilling tree code.');
                }
                return;
            }
        } catch {
            // Unreadable as an image file: let the classifier report it
        }
        // A gallery photo carries no location the app can read
        scanPhoto(photo.uri, null);
    }

    function retake() {
        setPhotoUri(null);
        setPhotoFix(null);
        setSelectedVariety(null);
        setLeafAttributes([]);
        setPhotoError(null);
        setAddError(null);
        setShowModelDetails(false);
        reset();
    }

    /** A tree's QR tag came into view: open that tree, the same way the QR-only scanner does. */
    async function openTagged(value: string) {
        if (lookingUpTag.current) return;
        const treeId = parseTreeCode(value);
        if (!treeId) return; // some other QR code in view: ignore it, the leaf scan carries on
        lookingUpTag.current = true;
        try {
            rootNavigation.navigate('TreeDetails', { tree: await getCoffeeTreeById(treeId) });
        } catch (cause) {
            // A tag for a tree that was deleted, or one this owner can't see
            setPhotoError(cause instanceof ApiError && cause.status === 404
                ? "This tree's QR code doesn't match any tree you can view."
                : describeApiError(cause, {}, "Couldn't look up this tree. Try again."));
        } finally {
            lookingUpTag.current = false;
        }
    }

    /** Opens the map of the farm this leaf is on (the nearest one) with the Add coffee tree sheet filled in. */
    async function addAsNewTree() {
        if (!photoUri) return;
        setAddError(null);
        try {
            const farms = (await getFarms()).filter((farm) => farm.access === 'owner');
            const farm = nearestTo(farms, (item) => item.coordinates, photoFix?.coordinates);
            if (!farm) {
                setAddError('Add a farm first, then add its trees.');
                return;
            }
            // Into the 3-step Add tree with this leaf already taken: the tree
            // photo comes next on the same camera
            rootNavigation.navigate('AddTree', {
                farmId: farm.id,
                leaf: {
                    leafPhotoUri: photoUri,
                    coordinates: photoFix?.coordinates,
                    variety: selectedVariety ?? undefined,
                    confidence: result?.confidence,
                    leafAttributes,
                },
            });
            retake();
        } catch (cause) {
            setAddError(describeApiError(cause, {}, "Couldn't load your farms. Try again."));
        }
    }

    if (capturing) {
        return (
            <View style={styles.cameraRoot}>
                <ScreenHeader title="Scan" left="back" variant="appBarDark" onLeftPress={() => navigation.navigate('Home')} />

                {cameraAccess === 'granted' && isFocused && (
                    <InAppCamera
                        hint="Take a photo of one coffee leaf, or point at a tree's QR code to open it"
                        notice={photoError}
                        locationLabel={fix ? fixLabel(fix) : null}
                        onReadQr={openTagged}
                        onCapture={(uri) => scanPhoto(uri, fix)}
                        onPickFromGallery={pickFromGallery}
                    />
                )}

                {(cameraAccess === 'denied' || cameraAccess === 'blocked') && (
                    <View style={styles.denied}>
                        <MaterialDesignIcons name="camera-off-outline" size={56} color={COLORS.rdTextInverse} />
                        {photoError && <Text style={styles.deniedText}>{photoError}</Text>}
                        <ActionButton
                            label={cameraAccess === 'blocked' ? 'Open settings' : 'Allow camera'}
                            tone="tonal"
                            shape="pill"
                            height={48}
                            onPress={cameraAccess === 'blocked' ? () => Linking.openSettings() : askForCamera}
                        />
                        <ActionButton label="Choose from gallery" icon="image-outline" tone="tonal" shape="pill" height={48} onPress={pickFromGallery} />
                    </View>
                )}
            </View>
        );
    }

    const rejected = result?.plausible_leaf === false;
    const sure = Boolean(result) && !rejected && result!.confidence >= SUGGEST_THRESHOLD;
    const percent = result ? Math.round(result.confidence * 100) : 0;
    // The other variety's own score when the server sends scores (a model with
    // a "not a coffee leaf" class doesn't split 100% between the two).
    const otherPercent = result ? otherVarietyPercent(result, percent) : 0;

    const modelLink = result?.notes ? (
        <>
            <Pressable onPress={() => setShowModelDetails((shown) => !shown)} accessibilityRole="button" hitSlop={12}>
                <Text style={styles.link}>{showModelDetails ? 'Hide model details' : 'Show model details'}</Text>
            </Pressable>
            {showModelDetails && <Text style={roasterStyles.bodySecondary}>{result.notes}</Text>}
        </>
    ) : null;

    const varietyChoice = (
        <View style={styles.choiceRow}>
            {(['arabica', 'robusta'] as Variety[]).map((variety) => {
                const selected = selectedVariety === variety;
                return (
                    <Pressable
                        key={variety}
                        onPress={() => setSelectedVariety(variety)}
                        style={[styles.choice, selected && styles.choiceSelected]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                    >
                        {selected && <MaterialDesignIcons name="check" size={20} color={COLORS.rdOnPrimaryContainer} />}
                        <Text style={styles.choiceLabel}>{NAME[variety]}</Text>
                    </Pressable>
                );
            })}
        </View>
    );

    const confidenceBar = result && (
        <View style={styles.barBlock}>
            <View style={styles.track}>
                <View style={[styles.fill, { width: `${percent}%` }]} />
                <View style={styles.thresholdMark} />
            </View>
            <View style={styles.barLabels}>
                <Text style={styles.barLabel}>0%</Text>
                <Text style={styles.barLabel}>80% needed to suggest a variety</Text>
            </View>
        </View>
    );

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="Leaf scan" left="back" variant="appBar" onLeftPress={retake} />

            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
                <View style={styles.preview}>
                    <Image source={{ uri: photoUri! }} style={styles.previewImage} accessible accessibilityRole="image" accessibilityLabel="The leaf photo being checked" />
                </View>

                {checking && (
                    <>
                        <View style={styles.card}>
                            <Text style={roasterStyles.titleSmall}>Checking the photo…</Text>
                            <View style={styles.track}>
                                <View style={[styles.working, result && styles.workingStep2]} />
                            </View>
                            <View style={styles.stepRow}>
                                <Text style={[roasterStyles.bodySecondary, result && styles.stepDone]}>1. Is this a coffee leaf?</Text>
                                <MaterialDesignIcons
                                    name={result ? 'check' : 'dots-horizontal'}
                                    size={20}
                                    color={result ? COLORS.rdPrimary : COLORS.rdText}
                                />
                            </View>
                            <View style={styles.stepRow}>
                                <Text style={roasterStyles.bodySecondary}>2. Arabica or Robusta?</Text>
                                <MaterialDesignIcons name="dots-horizontal" size={20} color={COLORS.rdText} />
                            </View>
                        </View>
                        <Pressable
                            onPress={retake}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
                        >
                            <Text style={styles.cancelLabel}>Cancel</Text>
                        </Pressable>
                    </>
                )}

                {error && !checking && (
                    <View style={styles.card}>
                        <Text style={roasterStyles.titleSmall}>Couldn't check this leaf</Text>
                        <Text style={roasterStyles.bodySecondary}>{error} You can still add the tree and choose its variety yourself.</Text>
                        {varietyChoice}
                    </View>
                )}

                {result && !checking && rejected && (
                    <>
                        <View style={styles.card}>
                            <View style={styles.statusRow}>
                                <MaterialDesignIcons name="close" size={24} color={COLORS.dangerInk} />
                                <Text style={[styles.statusLabel, styles.statusDanger]}>This doesn't look like a coffee leaf</Text>
                            </View>
                            <Text style={roasterStyles.bodySecondary}>
                                No variety is suggested. Brown objects, soil, bark, beans, paper or other plants are not treated as
                                coffee leaves. If it is a coffee leaf, retake the photo, or choose the variety yourself when you add the tree.
                            </Text>
                            <View style={styles.rule} />
                            <Text style={styles.subhead}>For a better photo</Text>
                            {[
                                'One leaf, top side up, filling most of the frame',
                                'Plain background and daylight, no shadows',
                                'Hold steady until the photo is sharp',
                            ].map((tip) => <Text key={tip} style={roasterStyles.bodyText}>{`•  ${tip}`}</Text>)}
                        </View>
                        <Pressable
                            onPress={addAsNewTree}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.anywayButton, pressed && styles.buttonPressed]}
                        >
                            <Text style={styles.anywayLabel}>Add tree anyway</Text>
                        </Pressable>
                    </>
                )}

                {result && !checking && !rejected && sure && (
                    <>
                        <View style={styles.card}>
                            <View style={styles.statusRow}>
                                <MaterialDesignIcons name="check" size={24} color={COLORS.rdPrimary} />
                                <Text style={styles.statusLabel}>Coffee leaf detected</Text>
                            </View>
                            <Text style={styles.verdict}>
                                {NAME[result.variety]}
                                <Text style={styles.verdictNote}>{`  ${percent}% confidence`}</Text>
                            </Text>
                            {confidenceBar}
                            <Text style={roasterStyles.bodySecondary}>
                                {`${NAME[OTHER[result.variety]]} ${otherPercent}%. Pilot model: it can be wrong, so check the leaf yourself. Tap the other variety to correct it.`}
                            </Text>
                            <View style={styles.rule} />
                            {varietyChoice}
                            <Text style={styles.subhead}>
                                Leaf attributes <Text style={styles.subheadNote}>(optional) · this leaf</Text>
                            </Text>
                            <LeafAttributeChecklist selected={leafAttributes} onChange={setLeafAttributes} />
                        </View>
                        {modelLink}
                    </>
                )}

                {result && !checking && !rejected && !sure && (
                    <View style={styles.card}>
                        <View style={styles.statusRow}>
                            <MaterialDesignIcons name="information-outline" size={24} color={COLORS.rdPrimary} />
                            <Text style={styles.statusLabel}>Not sure which variety this is</Text>
                        </View>
                        <Text style={styles.verdict}>
                            {`${NAME[result.variety]} ${percent}%`}
                            <Text style={styles.verdictNote}>{`  · ${NAME[OTHER[result.variety]]} ${otherPercent}%`}</Text>
                        </Text>
                        {confidenceBar}
                        <Text style={roasterStyles.bodySecondary}>
                            Below 80%, so nothing is selected. Retake in daylight with one leaf filling the frame, or choose the variety yourself.
                        </Text>
                        <View style={styles.rule} />
                        {varietyChoice}
                        <Text style={styles.subhead}>
                            Leaf attributes <Text style={styles.subheadNote}>(optional) · this leaf</Text>
                        </Text>
                        <LeafAttributeChecklist selected={leafAttributes} onChange={setLeafAttributes} />
                        {modelLink}
                    </View>
                )}

            </ScrollView>

            {/* The next step is fixed at the bottom, whatever the result and however
                long the card above it */}
            {addError && <Text style={[styles.errorText, styles.barError]}>{addError}</Text>}
            {checking ? (
                <ActionBar>
                    <ActionButton label="Cancel" tone="brandOutline" shape="pill" height={56} onPress={retake} />
                </ActionBar>
            ) : rejected ? (
                <ActionBar>
                    <ActionButton label="Gallery" icon="image-outline" tone="brandOutline" shape="pill" height={56} onPress={pickFromGallery} />
                    <ActionButton label="Retake photo" icon="camera-outline" tone="brand" shape="pill" height={56} onPress={retake} />
                </ActionBar>
            ) : (result || error) ? (
                <ActionBar>
                    <ActionButton label="Retake photo" icon="camera-outline" tone="brandOutline" shape="pill" height={56} onPress={retake} />
                    <ActionButton
                        label={`Add as new tree${selectedVariety ? ` (${NAME[selectedVariety]})` : ''}`}
                        icon="check"
                        tone="brand"
                        shape="pill"
                        height={56}
                        onPress={addAsNewTree}
                    />
                </ActionBar>
            ) : null}
        </View>
    );
}

/** The other variety's score in percent: from `scores` when the server sends
 * them, otherwise what the two-class model leaves over. */
export function otherVarietyPercent(result: LeafClassification, percent: number): number {
    const other = OTHER[result.variety];
    const score = result.scores?.find((entry) => entry.label === other)?.score;
    return score === undefined ? 100 - percent : Math.round(score * 100);
}
