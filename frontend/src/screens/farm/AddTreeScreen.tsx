import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import type { CameraRef, CameraStop } from '@maplibre/maplibre-react-native';
import GetLocation from 'react-native-get-location';
import ActionButton from '../../components/common/ActionButton';
import { TAB_SCAN_RISE } from '../../components/common/ActionBar';
import ChoiceDialog, { DialogChoice } from '../../components/common/ChoiceDialog';
import DateWheelPicker from '../../components/common/DateWheelPicker';
import FormField from '../../components/common/FormField';
import StepProgress from '../../components/common/StepProgress';
import InAppCamera from '../../components/camera/InAppCamera';
import LocationMarker from '../../components/farm/LocationMarker';
import Map, { MAX_ZOOM } from '../../components/farm/Map';
import VarietyButtons from '../../components/farm/VarietyButtons';
import StackTabBar, { TabName, useGoToTab } from '../../components/navigation/StackTabBar';
import AppDropdown from '../../components/wrappers/AppDropdown';
import { useMapStyle } from '../../hooks/useMapStyle';
import { ApiError, ServerUnreachableError } from '../../services/apiClient';
import { getConnectivity } from '../../services/offline/connectivity';
import { clearTreeDraft, getTreeDraft, saveTreeDraft } from '../../services/drafts/treeDraft';
import { getFarms } from '../../services/farms/getFarms';
import { addSetupTree } from '../../services/drafts/setupTrees';
import { emptyFarm } from '../../types/FarmTypes';
import { FarmBoundary, getFarmBoundary } from '../../services/farms/getBoundary';
import { getAddressForCoordinates } from '../../services/gis/geocoding';
import { createCoffeeTree, getCoffeeMarkers, queueNewTree } from '../../services/gis/getCoffeeMarkers';
import { choosePhoto, requestCameraAccess } from '../../services/photos/capturePhoto';
import { checkPhotoFoliage } from '../../services/photos/foliageCheck';
import { uploadTreePhoto } from '../../services/photos/photoStorage';
import { classifyLeaf } from '../../services/scanner/classifyLeaf';
import { COLORS, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY } from '../../styles/theme';
import { CoffeeTree } from '../../types/GISTypes';
import { Farm } from '../../types/FarmTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { describeApiError } from '../../utils/apiErrorMessage';
import { Corner, pointInRing } from '../../utils/boundaryEdit';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { formatDate } from '../../utils/dateFormatter';
import { nearestTo } from '../../utils/pinHitTest';
import { toIsoDate, fromIsoDate } from '../../utils/isoDate';

type AddTreeRoute = RouteProp<RootStackParams, 'AddTree'>
type AddTreeNav = StackNavigationProp<RootStackParams, 'AddTree'>
type Variety = CoffeeTree['coffeeType']

const STEP_LABELS = { 1: 'Photos', 2: 'Location', 3: 'Details' } as const
const NOT_A_LEAF = 'Not a coffee leaf. Try again.'

/** The leaf scan's Arabica share, 0-100, from its pick and how sure it was of it. */
function arabicaPct(suggestion: { variety: Variety; confidence: number }): number {
    const sure = Math.round(suggestion.confidence * 100)
    return suggestion.variety === 'arabica' ? sure : 100 - sure
}
const OUTSIDE_BOUNDARY = 'That spot is outside the farm boundary. Tap a spot inside it.'
const TREE_ZOOM = 19
/** The farm being set up has no id yet */
const SETUP_FARM_ID = 'setup'
const CAMERA_MOVE_MS = 300

/**
 * Add tree in three steps (Figma redesign row 2):
 * 1. Photos: the camera takes the whole tree, then stays open for one leaf.
 *    A photo that isn't a coffee leaf is turned away right there and the
 *    camera stays open (user feedback: "reject non-leaf image").
 * 2. Location: the pin starts where the leaf photo was taken; a tap moves it,
 *    and it shows there before "Use this spot".
 * 3. Details: variety as two big buttons, picked from the leaf scan; date
 *    planted optional; a check of everything with Change on each line.
 * Leaving half way (close, phone Back, or a tab) asks: keep editing, keep it
 * as a draft, or discard. A draft is offered again on Home and here.
 */
export default function AddTreeScreen() {
    const navigation = useNavigation<AddTreeNav>()
    const goToTab = useGoToTab()
    const { farmId: givenFarmId, resume, leaf, setup } = useRoute<AddTreeRoute>().params ?? {}
    const { mapStyle } = useMapStyle('Satellite Map')

    const [farms, setFarms] = useState<Farm[] | null>(null)
    const [farmId, setFarmId] = useState<string | undefined>(givenFarmId)
    const farm = farms?.find((entry) => entry.id === farmId)

    const [step, setStep] = useState<1 | 2 | 3>(1)
    const [cameraOk, setCameraOk] = useState<boolean | null>(null)
    const [treePhotoUri, setTreePhotoUri] = useState<string | undefined>()
    const [leafPhotoUri, setLeafPhotoUri] = useState<string | undefined>(leaf?.leafPhotoUri)
    const [checkingLeaf, setCheckingLeaf] = useState(false)
    const [cameraNotice, setCameraNotice] = useState<string | null>(null)
    const [suggestion, setSuggestion] = useState<{ variety: Variety; confidence: number } | null>(
        leaf?.variety && leaf.confidence !== undefined ? { variety: leaf.variety, confidence: leaf.confidence } : null)
    const [variety, setVariety] = useState<Variety | undefined>(leaf?.variety)
    // Trees to confirm: false while the variety is only the leaf scan's guess
    // ("Not sure"), true once the owner taps Arabica or Robusta
    const [varietyKnown, setVarietyKnown] = useState(false)
    const [coordinates, setCoordinates] = useState<[number, number] | undefined>(leaf?.coordinates)
    const [accuracy, setAccuracy] = useState<number | null>(null)
    const [pinFromPhoto, setPinFromPhoto] = useState(Boolean(leaf?.coordinates))
    const [datePlanted, setDatePlanted] = useState<Date | null>(null)
    const [wheelOpen, setWheelOpen] = useState(false)
    const [tried, setTried] = useState(false)
    const [saving, setSaving] = useState(false)
    const [saveError, setSaveError] = useState<string | null>(null)
    const [locationError, setLocationError] = useState<string | null>(null)
    const [leaving, setLeaving] = useState<null | { tab?: TabName }>(null)
    const [resumeOffer, setResumeOffer] = useState<{ farmName: string } | null>(null)
    const [trees, setTrees] = useState<CoffeeTree[]>([])
    const [boundary, setBoundary] = useState<FarmBoundary | null>(null)
    const cameraRef = useRef<CameraRef>(null)
    const [zoom, setZoom] = useState(TREE_ZOOM)
    const fix = useRef<{ coordinates: [number, number]; accuracy: number } | null>(null)

    // The owner's farms: the one asked for, or the one nearest the phone
    useEffect(() => {
        // Farm setup: the farm isn't saved yet, so it is the only choice
        if (setup) {
            setFarms([{ ...emptyFarm(), id: SETUP_FARM_ID, name: setup.name, coordinates: setup.coordinates }])
            setFarmId(SETUP_FARM_ID)
            return
        }
        getFarms().then((list) => {
            const own = list.filter((entry) => entry.access === 'owner' || entry.access === undefined)
            setFarms(own)
            if (!givenFarmId) {
                const near = nearestTo(own, (entry) => entry.coordinates ?? undefined, fix.current?.coordinates ?? leaf?.coordinates)
                setFarmId((near ?? own[0])?.id)
            }
        }).catch(() => setFarms([]))
    }, [givenFarmId, leaf?.coordinates, setup])

    // A draft waiting: Continue picks it up; otherwise ask, as the Figma's
    // "Finish the tree you started?"
    useEffect(() => {
        getTreeDraft().then((draft) => {
            if (!draft || setup) return
            if (resume) {
                restore(draft)
            } else if (!leaf) {
                setResumeOffer({ farmName: draft.farmName })
            }
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    function restore(draft: Awaited<ReturnType<typeof getTreeDraft>>) {
        if (!draft) return
        setFarmId(draft.farmId)
        setTreePhotoUri(draft.treePhotoUri)
        setLeafPhotoUri(draft.leafPhotoUri)
        setCoordinates(draft.coordinates)
        setAccuracy(draft.accuracy ?? null)
        setVariety(draft.variety)
        const suggested = draft.suggestedVariety ?? draft.variety
        if (suggested && draft.confidence !== undefined) setSuggestion({ variety: suggested, confidence: draft.confidence })
        setVarietyKnown(draft.varietyConfirmed ?? Boolean(draft.variety && draft.confidence === undefined))
        setDatePlanted(draft.datePlanted ? fromIsoDate(draft.datePlanted) : null)
        setStep(draft.step)
    }

    // Camera permission and a GPS fix, as soon as the screen opens
    useEffect(() => {
        requestCameraAccess().then((access) => setCameraOk(access.status === 'granted'))
        GetLocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 60000 })
            .then((location) => {
                fix.current = { coordinates: [location.longitude, location.latitude], accuracy: location.accuracy }
            })
            .catch(() => { /* no fix: the pin starts on the farm instead */ })
    }, [])

    // The farm's trees and outline for step 2
    useEffect(() => {
        if (!farmId || farmId === SETUP_FARM_ID) return
        getCoffeeMarkers(farmId).then(setTrees).catch(() => setTrees([]))
        getFarmBoundary(farmId).then(setBoundary).catch(() => setBoundary(null))
    }, [farmId])

    // The variety and date carried over to the next tree on the row are not work to lose
    const hasWork = Boolean(treePhotoUri || leafPhotoUri || coordinates)

    // Phone Back: a step back, or the leave dialog on the first step
    useFocusEffect(useCallback(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            if (step > 1) {
                setStep((step - 1) as 1 | 2)
                return true
            }
            if (hasWork) {
                setLeaving({})
                return true
            }
            return false
        })
        return () => sub.remove()
    }, [step, hasWork]))

    async function keepDraft() {
        if (!farm || setup) return
        await saveTreeDraft({
            farmId: farm.id,
            farmName: farm.name,
            farmCode: farm.code,
            step,
            treePhotoUri,
            leafPhotoUri,
            coordinates,
            accuracy,
            variety,
            confidence: suggestion?.confidence,
            suggestedVariety: suggestion?.variety,
            varietyConfirmed: varietyKnown,
            datePlanted: datePlanted ? toIsoDate(datePlanted) : '',
        })
    }

    function leave(tab?: TabName) {
        if (tab) goToTab(tab)
        else navigation.goBack()
    }

    function requestLeave(tab?: TabName) {
        if (!hasWork) return leave(tab)
        setLeaving({ tab })
    }

    // ----- Step 1: photos -----

    async function onTreePhoto(uri: string) {
        setCameraNotice(null)
        setTreePhotoUri(uri)
        // Started from a leaf scan: the leaf is already taken, so on to the pin
        if (leafPhotoUri) acceptLeaf(leafPhotoUri)
    }

    async function onLeafPhoto(uri: string) {
        setCameraNotice(null)
        setCheckingLeaf(true)
        try {
            const result = await classifyLeaf(uri)
            if (result.plausible_leaf === false || result.not_coffee_leaf) {
                setCameraNotice(NOT_A_LEAF)
                return
            }
            setSuggestion({ variety: result.variety, confidence: result.confidence })
            // The scan's answer is chosen for the owner; one tap changes it
            setVariety((current) => current ?? result.variety)
            acceptLeaf(uri)
        } catch (cause) {
            // No server or no model: the phone's own colour check still turns
            // away what is clearly not a leaf, and the owner picks the variety
            const local = await checkPhotoFoliage(uri)
            if (local?.looksLikeFoliage === false) {
                setCameraNotice(NOT_A_LEAF)
                return
            }
            if (!(cause instanceof ServerUnreachableError) && !(cause instanceof ApiError)) {
                setCameraNotice(null)
            }
            acceptLeaf(uri)
        } finally {
            setCheckingLeaf(false)
        }
    }

    function acceptLeaf(uri: string) {
        setLeafPhotoUri(uri)
        if (!coordinates) {
            const start = fix.current?.coordinates ?? farm?.coordinates ?? undefined
            if (start) {
                setCoordinates(start)
                setAccuracy(fix.current?.accuracy ?? null)
                setPinFromPhoto(Boolean(fix.current))
            }
        }
        setStep(2)
    }

    async function pickFromGallery() {
        const photo = await choosePhoto()
        if (photo.status !== 'taken') return
        if (!treePhotoUri) onTreePhoto(photo.uri)
        else onLeafPhoto(photo.uri)
    }

    // ----- Step 2: location -----

    function moveCamera(stop: CameraStop) {
        cameraRef.current?.setCamera({ ...stop, animationMode: 'easeTo', animationDuration: CAMERA_MOVE_MS })
        setTimeout(() => cameraRef.current?.setCamera({}), CAMERA_MOVE_MS + 50)
    }

    const outside = (spot: [number, number]) =>
        Boolean(boundary?.edited && boundary.polygon && !pointInRing(spot, boundary.polygon as Corner[]))

    function onMapPress(event: { geometry: { coordinates: number[] } }) {
        const spot: [number, number] = [event.geometry.coordinates[0], event.geometry.coordinates[1]]
        if (outside(spot)) {
            setLocationError(OUTSIDE_BOUNDARY)
            return
        }
        setLocationError(null)
        setCoordinates(spot)
        setPinFromPhoto(false)
        setAccuracy(null)
    }

    function useThisSpot() {
        if (!coordinates) {
            setLocationError('Tap the map where the tree is.')
            return
        }
        if (outside(coordinates)) {
            setLocationError(OUTSIDE_BOUNDARY)
            return
        }
        setStep(3)
    }

    // ----- Step 3: details and save -----

    // "Not sure" needs a guess to keep; during farm setup every tree is picked
    const offerNotSure = Boolean(suggestion) && !setup

    const problems = {
        variety: !variety ? 'Choose Arabica or Robusta.' : undefined,
        photos: !treePhotoUri || !leafPhotoUri ? 'Take the tree photo and the leaf photo.' : undefined,
        location: !coordinates ? 'Place the tree on the map.' : undefined,
        datePlanted: datePlanted && datePlanted > new Date() ? 'Date planted must be today or in the past.' : undefined,
        farm: !farm ? 'Choose the farm this tree is on.' : undefined,
    }
    const problemCount = Object.values(problems).filter(Boolean).length

    async function save(addAnother: boolean) {
        setTried(true)
        setSaveError(null)
        if (problemCount > 0 || !farm || !coordinates || !variety) return
        if (setup) {
            // Handed back to farm setup, which saves it with the farm
            addSetupTree({ coffeeType: variety, coordinates, datePlanted, treePhotoUri, leafPhotoUri })
            await finish(addAnother, null, null)
            return
        }
        setSaving(true)
        const address = await getAddressForCoordinates(coordinates).catch(() => undefined)
        const details = {
            name: '', coffeeType: variety, datePlanted, coordinates, address: address ?? undefined, leafAttributes: [],
            ...(suggestion && { aiArabicaPct: arabicaPct(suggestion), varietyConfirmed: varietyKnown }),
        }
        const keepOnPhone = async () => {
            await queueNewTree(farm.id, farm.name, details as never, { tree: treePhotoUri, leaf: leafPhotoUri })
            await finish(addAnother, null, "Saved on this phone. It uploads when you're back online.")
        }
        try {
            if (getConnectivity() === 'offline') return await keepOnPhone()
            let treePhotoPath: string | undefined
            let leafPhotoPath: string | undefined
            let notice: string | null = null
            try {
                [treePhotoPath, leafPhotoPath] = await Promise.all([
                    treePhotoUri ? uploadTreePhoto(farm.id, treePhotoUri, 'tree') : undefined,
                    leafPhotoUri ? uploadTreePhoto(farm.id, leafPhotoUri, 'leaf') : undefined,
                ])
            } catch (cause) {
                if (cause instanceof ServerUnreachableError) return await keepOnPhone()
                if (cause instanceof ApiError && cause.status === 503) {
                    notice = "Saved without its photos: photo storage isn't set up on the server yet."
                } else {
                    setSaveError("Couldn't upload the photos. Check your connection and try again.")
                    return
                }
            }
            const saved = await createCoffeeTree(farm.id, { ...details, treePhotoPath, leafPhotoPath })
            await finish(addAnother, saved, notice)
        } catch (cause) {
            if (cause instanceof ServerUnreachableError) return await keepOnPhone()
            setSaveError(describeApiError(cause, {}, "Couldn't save this tree. Check your connection and try again."))
        } finally {
            setSaving(false)
        }
    }

    async function finish(addAnother: boolean, saved: CoffeeTree | null, notice: string | null) {
        await clearTreeDraft()
        if (addAnother) {
            // The next tree on the row: same farm and variety, fresh photos and pin
            setTreePhotoUri(undefined)
            setLeafPhotoUri(undefined)
            setCoordinates(undefined)
            setSuggestion(null)
            // A guess belonged to that tree's leaf; a variety the owner knew carries over
            if (!varietyKnown) setVariety(undefined)
            setTried(false)
            setStep(1)
            setCameraNotice(notice ?? (setup ? 'Tree added. Take the next tree\'s photo.' : 'Tree saved. Take the next tree\'s photo.'))
            return
        }
        if (setup) {
            navigation.goBack()
            return
        }
        const params = { farmId: farm!.id, savedTree: saved ?? undefined, savedNotice: notice ?? undefined }
        // Back to the farm map it was started from, or onto a fresh one
        const state = navigation.getState()
        if (state.routes[state.index - 1]?.name === 'ViewMap') navigation.popTo('ViewMap', params, { merge: true })
        else navigation.replace('ViewMap', params)
    }

    // ----- Layout -----

    const farmLabel = farm ? `${farm.name}${farm.code ? ` · ${farm.code}` : ''}` : 'Choose a farm'
    const header = (
        <View style={styles.header}>
            <Pressable onPress={() => requestLeave()} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} style={styles.close}>
                <MaterialDesignIcons name="close" size={24} color={step === 1 ? COLORS.rdTextInverse : COLORS.rdText} />
            </Pressable>
            <View style={styles.headerText}>
                <Text style={[styles.title, step === 1 && styles.titleInverse]}>Add tree</Text>
                <Text style={[styles.subtitle, step === 1 && styles.subtitleInverse]} numberOfLines={1}>{farmLabel}</Text>
            </View>
        </View>
    )

    const dialogs = (
        <>
            <ChoiceDialog
                visible={leaving !== null}
                icon={leaving?.tab ? 'home-outline' : 'help-circle-outline'}
                title={leaving?.tab ? `Go to ${leaving.tab === 'Scanner' ? 'Scan' : leaving.tab}?` : 'Leave this tree?'}
                message={leaving?.tab
                    ? `You are adding a tree on ${farm?.name ?? 'your farm'}. Finish it, or leave it for later.`
                    : setup ? "This tree isn't added to the farm yet. If you leave, its photos and pin are lost."
                        : 'Your photos and pin can stay on this phone as a draft. You can finish it later from Home.'}
                onDismiss={() => setLeaving(null)}
                choices={[
                    { label: leaving?.tab ? 'Continue adding tree' : 'Keep editing', onPress: () => setLeaving(null) },
                    ...(setup ? [] : [{ label: leaving?.tab ? `Keep as draft, go ${leaving.tab === 'Scanner' ? 'to Scan' : leaving.tab}` : 'Save draft and leave', kind: 'secondary', onPress: async () => { const tab = leaving?.tab; setLeaving(null); await keepDraft(); leave(tab) } }]),
                    { label: leaving?.tab ? `Discard tree, go ${leaving.tab === 'Scanner' ? 'to Scan' : leaving.tab}` : 'Discard tree', kind: 'danger', onPress: async () => { const tab = leaving?.tab; setLeaving(null); await clearTreeDraft(); leave(tab) } },
                ] as DialogChoice[]}
            />
            <ChoiceDialog
                visible={resumeOffer !== null}
                icon="playlist-edit"
                title="Finish the tree you started?"
                message={`You started a tree on ${resumeOffer?.farmName ?? 'a farm'}. Its photos and pin are saved on this phone.`}
                onDismiss={() => setResumeOffer(null)}
                choices={[
                    { label: 'Continue that tree', onPress: async () => { setResumeOffer(null); restore(await getTreeDraft()) } },
                    { label: 'Discard it and start new', kind: 'secondary', onPress: async () => { setResumeOffer(null); await clearTreeDraft() } },
                    { label: 'Cancel', kind: 'quiet', onPress: () => { setResumeOffer(null); navigation.goBack() } },
                ]}
            />
        </>
    )

    if (step === 1) {
        const phase = treePhotoUri ? 'leaf' : 'tree'
        return (
            <View style={styles.dark}>
                {cameraOk === false ? (
                    <View style={styles.noCamera}>
                        {header}
                        <Text style={styles.noCameraText}>The camera is off for this app. Turn it on in the phone's settings, or choose the photos from the gallery.</Text>
                        <ActionButton label={phase === 'tree' ? 'Choose tree photo' : 'Choose leaf photo'} tone="brand" shape="pill" height={56} onPress={pickFromGallery} />
                        {cameraNotice && <Text style={styles.noCameraNotice}>{cameraNotice}</Text>}
                    </View>
                ) : cameraOk ? (
                    <InAppCamera
                        stayOpen
                        busy={checkingLeaf}
                        onCapture={phase === 'tree' ? onTreePhoto : onLeafPhoto}
                        onCancel={() => requestLeave()}
                        hint={checkingLeaf ? 'Checking the leaf…' : phase === 'tree' ? (leafPhotoUri ? 'Leaf added. Now take the tree photo' : 'Take a photo of the whole tree') : 'Now take a photo of one leaf'}
                        notice={cameraNotice}
                        onPickFromGallery={pickFromGallery}
                        topSlot={
                            // Only the photos still to take: a photo already taken drops
                            // off, e.g. after a leaf from Scan only "Tree" is left (Robe, Nov 12)
                            <View style={styles.chips} pointerEvents="none">
                                {!treePhotoUri && (
                                    <View style={[styles.chip, phase === 'tree' && styles.chipActive]}>
                                        <MaterialDesignIcons name="pine-tree" size={14} color={phase === 'tree' ? COLORS.rdText : COLORS.rdTextInverse} />
                                        <Text style={[styles.chipText, phase === 'tree' && styles.chipTextActive]} textBreakStrategy="simple">{leafPhotoUri ? 'Tree photo' : '1 · Tree'}</Text>
                                    </View>
                                )}
                                {!leafPhotoUri && (
                                    <View style={[styles.chip, phase === 'leaf' && styles.chipActive]}>
                                        <MaterialDesignIcons name="leaf" size={14} color={phase === 'leaf' ? COLORS.rdText : COLORS.rdTextInverse} />
                                        <Text style={[styles.chipText, phase === 'leaf' && styles.chipTextActive]} textBreakStrategy="simple">{treePhotoUri ? 'Leaf photo' : '2 · Leaf'}</Text>
                                    </View>
                                )}
                            </View>
                        }
                        thumbnail={treePhotoUri ? (
                            <Pressable onPress={() => setTreePhotoUri(undefined)} accessibilityRole="button" accessibilityLabel="Retake the tree photo" style={styles.thumbWrap}>
                                <Image source={{ uri: treePhotoUri }} style={styles.thumb} />
                                <Text style={styles.thumbLabel}>Tree ✓</Text>
                            </Pressable>
                        ) : undefined}
                    />
                ) : (
                    <ActivityIndicator style={styles.grow} color={COLORS.rdTextInverse} />
                )}
                {checkingLeaf && (
                    <View style={styles.checking} pointerEvents="none">
                        <ActivityIndicator color={COLORS.rdTextInverse} />
                    </View>
                )}
                {dialogs}
            </View>
        )
    }

    return (
        <View style={styles.screen}>
            {header}
            <View style={styles.progress}>
                <StepProgress step={step} total={3} label={STEP_LABELS[step]} />
            </View>

            {step === 2 ? (
                <View style={styles.grow}>
                    <View style={styles.banner}>
                        <MaterialDesignIcons name={pinFromPhoto ? 'camera-outline' : 'gesture-tap'} size={18} color={COLORS.rdText} />
                        <View style={styles.grow}>
                            <Text style={styles.bannerTitle}>
                                {pinFromPhoto ? `From your leaf photo${accuracy ? ` · ±${Math.round(accuracy)} m` : ''}` : coordinates ? 'Pin placed' : 'Tap the map where the tree is'}
                            </Text>
                            <Text style={styles.bannerText}>Tap the map where the tree is. The pin moves there so you can check it first.</Text>
                        </View>
                    </View>
                    <View style={styles.mapWrap}>
                        <Map
                            ref={cameraRef}
                            mapStyle={mapStyle}
                            coffeeMarkers={trees}
                            centre={coordinates ?? farm?.coordinates ?? undefined}
                            zoom={TREE_ZOOM}
                            uncontrolledCamera
                            minZoom={14}
                            onMapPress={onMapPress}
                            onRegionChange={(_centre, z) => setZoom(z)}
                        >
                            {coordinates && <LocationMarker coordinate={coordinates} />}
                        </Map>
                        <View style={styles.mapControls}>
                            <Pressable style={styles.mapButton} onPress={() => moveCamera({ zoomLevel: Math.min(MAX_ZOOM, zoom + 1) })} accessibilityRole="button" accessibilityLabel="Zoom in">
                                <MaterialDesignIcons name="plus" size={22} color={COLORS.rdText} />
                            </Pressable>
                            <Pressable style={styles.mapButton} onPress={() => moveCamera({ zoomLevel: Math.max(14, zoom - 1) })} accessibilityRole="button" accessibilityLabel="Zoom out">
                                <MaterialDesignIcons name="minus" size={22} color={COLORS.rdText} />
                            </Pressable>
                        </View>
                        <Pressable
                            style={[styles.mapButton, styles.locate]}
                            onPress={() => {
                                const here = fix.current?.coordinates
                                if (here) { moveCamera({ centerCoordinate: here }); onMapPress({ geometry: { coordinates: here } }) }
                            }}
                            accessibilityRole="button"
                            accessibilityLabel="Put the pin where I am"
                        >
                            <MaterialDesignIcons name="crosshairs-gps" size={22} color={COLORS.rdText} />
                        </Pressable>
                    </View>
                    {locationError && <Text style={styles.error}>{locationError}</Text>}
                    {coordinates && <Text style={styles.coords}>{formatCoordinates(coordinates)}</Text>}
                    <View style={[styles.actions, { paddingBottom: TAB_SCAN_RISE }]}>
                        <View style={styles.back}><ActionButton label="Back" icon="arrow-left" tone="brandOutline" shape="pill" height={56} onPress={() => setStep(1)} /></View>
                        <View style={styles.grow}><ActionButton label="Use this spot" tone="brand" shape="pill" height={56} onPress={useThisSpot} /></View>
                    </View>
                </View>
            ) : (
                <>
                    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
                        {tried && problemCount > 0 && (
                            <View style={styles.errorBanner} accessibilityLiveRegion="polite">
                                <MaterialDesignIcons name="alert-circle-outline" size={18} color={COLORS.dangerInk} />
                                <Text style={styles.errorBannerText}>{problemCount === 1 ? '1 thing to fix before saving' : `${problemCount} things to fix before saving`}</Text>
                            </View>
                        )}
                        {(farms?.length ?? 0) > 1 && (
                            <FormField label="Farm" required error={tried ? problems.farm : undefined}>
                                <AppDropdown
                                    data={(farms ?? []).map((entry) => ({ label: entry.code ? `${entry.name} · ${entry.code}` : entry.name, value: entry.id }))}
                                    labelField="label"
                                    valueField="value"
                                    value={farmId ?? ''}
                                    placeholder="Choose farm"
                                    onChange={(choice) => setFarmId(String(choice.value))}
                                />
                            </FormField>
                        )}
                        <FormField
                            label="Variety"
                            required={!offerNotSure}
                            error={tried ? problems.variety : undefined}
                            helper={offerNotSure && suggestion
                                ? `AI guess: Arabica ${arabicaPct(suggestion)}%, Robusta ${100 - arabicaPct(suggestion)}%. Pick a variety only if you know it for sure; that marks it confirmed. Not sure? Keep the AI guess. You can confirm it later from Trees to confirm on the Farms tab.`
                                : suggestion
                                    ? `Suggested from the leaf photo (${Math.round(suggestion.confidence * 100)}% sure). Tap the other one if it is wrong.`
                                    : 'Choose the one this tree is.'}
                        >
                            <VarietyButtons
                                value={offerNotSure && !varietyKnown ? null : variety}
                                onChange={(picked) => { setVariety(picked); setVarietyKnown(true) }}
                                invalid={tried && Boolean(problems.variety)}
                                notSure={offerNotSure && suggestion ? {
                                    selected: !varietyKnown,
                                    onPress: () => { setVariety(suggestion.variety); setVarietyKnown(false) },
                                } : undefined}
                            />
                        </FormField>
                        <FormField label="Date planted" error={tried ? problems.datePlanted : undefined} helper="Optional. We never guess a planting date.">
                            <Pressable onPress={() => setWheelOpen(true)} style={styles.dateField} accessibilityRole="button" accessibilityLabel="Pick date planted">
                                <Text style={datePlanted ? styles.dateValue : styles.datePlaceholder}>
                                    {datePlanted ? formatDate(datePlanted) : 'Pick a date (leave blank if unknown)'}
                                </Text>
                                <MaterialDesignIcons name="calendar-blank-outline" size={22} color={COLORS.rdText} />
                            </Pressable>
                            {datePlanted && (
                                <Pressable onPress={() => setDatePlanted(null)} accessibilityRole="button" hitSlop={8}>
                                    <Text style={styles.link}>Clear date</Text>
                                </Pressable>
                            )}
                        </FormField>

                        <View style={styles.checkCard}>
                            <Text style={styles.checkHeading}>Check before saving</Text>
                            <CheckLine icon="camera-outline" label="Photos" value={treePhotoUri && leafPhotoUri ? 'Tree photo and leaf photo added' : 'Missing'} invalid={tried && Boolean(problems.photos)} onChange={() => { setTreePhotoUri(undefined); setLeafPhotoUri(undefined); setStep(1) }} />
                            <CheckLine icon="map-marker-outline" label="Location" value={coordinates ? `${formatCoordinates(coordinates)}${accuracy ? ` · ±${Math.round(accuracy)} m` : ''}` : 'Missing'} invalid={tried && Boolean(problems.location)} onChange={() => setStep(2)} />
                            <CheckLine icon="pound" label="Tree ID" value="Given when you save" />
                        </View>
                        {saveError && <Text style={styles.error}>{saveError}</Text>}
                    </ScrollView>
                    <View style={[styles.footer]}>
                        <View style={styles.actions}>
                            <View style={styles.back}><ActionButton label="Back" icon="arrow-left" tone="brandOutline" shape="pill" height={56} onPress={() => setStep(2)} /></View>
                            <View style={styles.grow}><ActionButton label="Save tree" icon="check" tone="brand" shape="pill" height={56} onPress={() => save(false)} loading={saving} /></View>
                        </View>
                        <Pressable onPress={() => save(true)} disabled={saving} accessibilityRole="button" style={styles.addAnother}>
                            <Text style={styles.link}>Save and add another tree</Text>
                        </Pressable>
                    </View>
                </>
            )}

            <DateWheelPicker
                visible={wheelOpen}
                title="When was it planted?"
                mode="day"
                value={datePlanted ? { year: datePlanted.getFullYear(), month: datePlanted.getMonth(), day: datePlanted.getDate() } : null}
                onCancel={() => setWheelOpen(false)}
                onConfirm={(value) => { setWheelOpen(false); setDatePlanted(new Date(value.year, value.month, value.day)) }}
            />
            <StackTabBar active="Farms" onTabPress={(tab) => requestLeave(tab)} />
            {dialogs}
        </View>
    )
}

function CheckLine({ icon, label, value, onChange, invalid = false }: { icon: string; label: string; value: string; onChange?: () => void; invalid?: boolean }) {
    return (
        <View style={styles.checkLine}>
            <MaterialDesignIcons name={icon as never} size={20} color={invalid ? COLORS.dangerInk : COLORS.rdTextSecondary} />
            <View style={styles.grow}>
                <Text style={styles.checkLabel}>{label}</Text>
                <Text style={[styles.checkValue, invalid && { color: COLORS.dangerInk }]}>{value}</Text>
            </View>
            {onChange && (
                <Pressable onPress={onChange} accessibilityRole="button" accessibilityLabel={`Change ${label.toLowerCase()}`} hitSlop={12} style={styles.changeButton}>
                    <Text style={styles.link}>Change</Text>
                </Pressable>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: COLORS.rdSurface },
    dark: { flex: 1, backgroundColor: COLORS.rdSurfaceInverse },
    grow: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: RD_SHAPE.gutter, paddingTop: 12, paddingBottom: 8 },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerText: { flex: 1 },
    title: { fontFamily: TYPOGRAPHY.displayFamily, fontWeight: TYPOGRAPHY.displayWeight, fontSize: 22, lineHeight: 28, color: COLORS.rdText },
    titleInverse: { color: COLORS.rdTextInverse },
    subtitle: { ...TEXT_STYLES.body, color: COLORS.rdTextSecondary },
    subtitleInverse: { color: COLORS.rdTextInverse },
    progress: { paddingHorizontal: RD_SHAPE.gutter },
    chips: { position: 'absolute', top: 76, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: RD_SHAPE.pill, backgroundColor: COLORS.rdHintChip },
    chipActive: { backgroundColor: COLORS.rdCard },
    chipText: { ...TEXT_STYLES.labelMedium, color: COLORS.rdTextInverse },
    chipTextActive: { color: COLORS.rdText },
    thumbWrap: { width: 56, alignItems: 'center', gap: 2 },
    thumb: { width: 48, height: 48, borderRadius: 8, borderWidth: 2, borderColor: COLORS.rdTextInverse },
    thumbLabel: { ...TEXT_STYLES.body, fontSize: 11, color: COLORS.rdTextInverse },
    checking: { position: 'absolute', top: '45%', left: 0, right: 0, alignItems: 'center' },
    noCamera: { flex: 1, gap: 16, padding: RD_SHAPE.gutter },
    noCameraText: { ...TEXT_STYLES.body, color: COLORS.rdTextInverse },
    noCameraNotice: { ...TEXT_STYLES.labelMedium, color: COLORS.rdTextInverse },
    banner: { flexDirection: 'row', gap: 8, marginHorizontal: RD_SHAPE.gutter, marginVertical: 8, padding: 12, borderRadius: 12, backgroundColor: COLORS.rdPrimaryContainer },
    bannerTitle: { ...TEXT_STYLES.labelMedium, color: COLORS.rdText },
    bannerText: { ...TEXT_STYLES.body, fontSize: 12, color: COLORS.rdTextSecondary },
    mapWrap: { flex: 1, marginHorizontal: RD_SHAPE.gutter, borderRadius: RD_SHAPE.card, overflow: 'hidden', backgroundColor: COLORS.rdContainerHigh },
    mapControls: { position: 'absolute', top: 12, right: 12, borderRadius: 12, overflow: 'hidden', backgroundColor: COLORS.rdCard },
    mapButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.rdCard },
    locate: { position: 'absolute', right: 12, bottom: 12, borderRadius: 22 },
    coords: { ...TEXT_STYLES.body, color: COLORS.rdTextSecondary, paddingHorizontal: RD_SHAPE.gutter, paddingTop: 6 },
    error: { ...TEXT_STYLES.body, color: COLORS.dangerInk, paddingHorizontal: RD_SHAPE.gutter, paddingTop: 6 },
    actions: { flexDirection: 'row', gap: 8, paddingHorizontal: RD_SHAPE.gutter, paddingTop: 12 },
    back: { flexBasis: 120 },
    body: { padding: RD_SHAPE.gutter, gap: 12 },
    errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, backgroundColor: '#FBE4E2' },
    errorBannerText: { ...TEXT_STYLES.labelMedium, color: COLORS.dangerInk },
    dateField: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: COLORS.rdBorder, backgroundColor: COLORS.rdCard },
    dateValue: { ...TEXT_STYLES.body, fontSize: 16, color: COLORS.rdText },
    datePlaceholder: { ...TEXT_STYLES.body, fontSize: 16, color: COLORS.rdTextSecondary },
    link: { ...TEXT_STYLES.labelMedium, color: COLORS.rdPrimary },
    checkCard: { padding: 16, gap: 4, borderRadius: RD_SHAPE.card, backgroundColor: COLORS.rdCard },
    checkHeading: { ...TEXT_STYLES.labelMedium, color: COLORS.rdTextSecondary },
    checkLine: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
    checkLabel: { ...TEXT_STYLES.body, fontSize: 12, color: COLORS.rdTextSecondary },
    checkValue: { ...TEXT_STYLES.body, color: COLORS.rdText },
    changeButton: { minHeight: 44, justifyContent: 'center' },
    // Clear of the Scan button, which rises out of the tab bar below
    footer: { paddingBottom: TAB_SCAN_RISE },
    addAnother: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
})
