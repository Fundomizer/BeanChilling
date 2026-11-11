import { Image, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, Share, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useRef, useState } from "react";
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import QRCode from 'react-native-qrcode-svg';
import { RootStackParams } from "../../types/navigationTypes";
import ScreenHeader from "../../components/common/ScreenHeader";
import FactRow from "../../components/roaster/FactRow";
import DeleteBarAction from "../../components/common/DeleteBarAction";
import { roasterStyles } from "../../styles/roaster/roasterStyles";
import { guestTreeDetailsStyles as heroStyles } from "../../styles/guest/guestTreeDetailsStyles";
import { guestFarmDetailsStyle as farmDetailsStyles } from "../../styles/guest/guestStyles";
import PendingNotice from "../../components/common/PendingNotice";
import TreePhotoViewer from "../../components/farm/TreePhotoViewer";
import SwipeHintArrow from "../../components/farm/SwipeHintArrow";
import { formatDate } from "../../utils/dateFormatter";
import { formatCoordinates } from "../../utils/coordinatesFormatter";
import { photoSource } from "../../services/photos/photoStorage";
import { deleteCoffeeTree } from "../../services/gis/getCoffeeMarkers";
import { isFarmOwner } from "../../services/auth/session";
import { LEAF_ATTRIBUTES, LeafAttribute } from "../../constants/leafAttributes";
import { saveQrImage } from "../../services/qr/saveQrImage";
import { useTightRow } from '../../hooks/useLargeFont';
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { describeApiError } from "../../utils/apiErrorMessage";
import { confirmDestructive } from "../../utils/confirmDestructive";
import { discardChange, pendingChangeFor } from "../../services/offline/sync";
import { fileUri } from "../../services/offline/photoFiles";
import { COLORS } from "../../styles/theme";
import { treeIdLabel, treeLabel, treeNameLine, treeTraitFacts } from "../../utils/treeDisplayId";
import { treeDetailsScreenStyles as styles } from "../../styles/farm/treeDetailsScreenStyle";
import { codeTail } from "../../utils/codeTail";

const QR_SIZE = 104

// The saved image is drawn separately, larger than the on-screen code and with
// a white margin around it, so it stays sharp when printed and scans reliably
// (a QR code needs a quiet zone of blank space around it to be found).
const QR_EXPORT_SIZE = 640
const QR_EXPORT_MARGIN = 48

type TreeDetailsNav = StackNavigationProp<RootStackParams, 'TreeDetails'>;

/** "Glossy surface, Wavy edges" for the ticked attributes, in their usual order. */
function leafAttributeLabels(attributes: LeafAttribute[]): string {
    return LEAF_ATTRIBUTES.filter((item) => attributes.includes(item.value)).map((item) => item.label).join(', ');
}

export default function TreeDetailsScreen() {
    const largeFont = useTightRow()

    const navigation = useNavigation<TreeDetailsNav>();
    const route = useRoute<RouteProp<RootStackParams, 'TreeDetails'>>()
    const { tree } = route.params;

    const [activePhoto, setActivePhoto] = useState<'tree' | 'leaf'>('tree');
    // Photos that wouldn't load; each shows the placeholder instead of a blank page
    const [failedPhotos, setFailedPhotos] = useState<string[]>([]);
    // The tree and leaf photos sit side by side and swipe; one page is as wide as the hero
    const photoPagerRef = useRef<ScrollViewInstance>(null);
    const [heroWidth, setHeroWidth] = useState(0);
    // Tapping a photo opens it full size
    const [viewerOpen, setViewerOpen] = useState(false);
    // Deleting hits the network, so a second tap while it's in flight would
    // fire the request twice -- tracked separately from a load-style error
    // since this screen has no form to fall back to on failure.
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [qrNotice, setQrNotice] = useState<string | null>(null);
    const [savingQr, setSavingQr] = useState(false);
    // The off-screen, print-sized QR that Save QR captures (see QR_EXPORT_SIZE)
    const exportQrRef = useRef<{ toDataURL: (callback: (base64: string) => void) => void } | null>(null);

    // Still in the outbox (added, edited or deleted offline): read-only until
    // it has uploaded, with the waiting change discardable instead
    const pending = tree.syncState;
    const [discarding, setDiscarding] = useState(false);
    // Only the tree's owner edits or deletes it; a roaster it's shared with
    // just views it (the server enforces the same rule, this hides the buttons).
    const canEdit = isFarmOwner() && !pending;
    // Keeps Delete Tree Record clear of the phone's navigation bar
    const bottomSpace = useBottomSafeSpace();

    const isArabica = tree.coffeeType === 'arabica';
    // "SAMCIS Coffee Plantation · SCP-01": the farm code is the display ID less its tree number
    const farmLabel = tree.displayId ? `${tree.farm}${codeTail(tree.displayId.replace(/-[ART]\d+$/, ''))}` : tree.farm;
    // A photo taken offline is shown from the phone until it has uploaded
    function photoFor(which: 'tree' | 'leaf') {
        const localPhoto = which === 'tree' ? tree.localTreePhoto : tree.localLeafPhoto;
        return localPhoto
            ? { uri: fileUri(localPhoto) }
            : photoSource(which === 'tree' ? tree.treePhotoUrl : tree.leafPhotoUrl);
    }
    const photoPages = [
        { which: 'tree' as const, source: photoFor('tree') },
        { which: 'leaf' as const, source: photoFor('leaf') },
    ];

    function showPhoto(which: 'tree' | 'leaf') {
        setActivePhoto(which);
        photoPagerRef.current?.scrollTo({ x: which === 'tree' ? 0 : heroWidth, animated: true });
    }

    // Swiping inside the full-size viewer moves this pager too, so closing it
    // leaves the same photo showing
    function handleViewerIndexChange(index: number) {
        setActivePhoto(index === 0 ? 'tree' : 'leaf');
        photoPagerRef.current?.scrollTo({ x: index * heroWidth, animated: false });
    }

    // A swipe settles on a page; the Tree / Leaf pills follow it
    function handlePhotoSwipeEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
        if (heroWidth <= 0) return;
        setActivePhoto(Math.round(event.nativeEvent.contentOffset.x / heroWidth) === 0 ? 'tree' : 'leaf');
    }

    function handleEditPress() {
        navigation.navigate('TreeForm', { tree })
    }

    async function handleDiscardPending() {
        const confirmed = await confirmDestructive({
            title: 'Discard the waiting change?',
            message: pending && String(tree.id).startsWith('local-')
                ? `"${treeLabel(tree)}" hasn't been uploaded, so discarding it loses it for good, photos included.`
                : "Your change to this tree hasn't been uploaded, so it goes back to how it was last saved.",
            confirmLabel: 'Discard',
            cancelLabel: 'Keep it',
        });
        if (!confirmed) return;

        setDiscarding(true);
        const entry = await pendingChangeFor('tree', tree.id);
        if (entry) await discardChange(entry);
        navigation.goBack();
    }

    async function handleDeletePress() {
        // One tap used to delete the record outright. It can't be undone, and a
        // printed copy of its QR code stops working, so both are said up front.
        const confirmed = await confirmDestructive({
            title: `Delete tree ${tree.displayId ?? treeLabel(tree)}?`,
            message: 'Its photos, leaf results and QR record will be removed. The QR tag on the tree will stop working.',
            confirmLabel: 'Delete tree',
        });
        if (!confirmed) return;

        setDeleting(true);
        setDeleteError(null);
        try {
            await deleteCoffeeTree(tree);
            navigation.goBack();
        } catch (cause) {
            setDeleteError(describeApiError(cause, {}, "Couldn't delete this tree. Try again."));
        } finally {
            setDeleting(false);
        }
    }

    /** Saves the code into the phone's gallery as an image (Figure 34's "Download QR"). */
    async function handleSaveQrPress() {
        const exportQr = exportQrRef.current
        if (savingQr || !exportQr || !tree.qrCode) return

        setSavingQr(true)
        setQrNotice(null)
        try {
            const png = await new Promise<string>((resolve) => exportQr.toDataURL(resolve))
            const result = await saveQrImage(png, tree.qrCode)

            if (result.status === 'saved') {
                setQrNotice('Saved to your gallery in the BeanChilling album.')
            } else if (result.status === 'denied') {
                setQrNotice('Storage access is needed to save the code. You can still share it.')
            } else {
                setQrNotice("Couldn't save the code as an image. You can still share it.")
            }
        } finally {
            setSavingQr(false)
        }
    }

    /** Hands the code to whatever the phone can share with: chat, mail, notes. */
    async function handleShareQrPress() {
        setQrNotice(null)

        try {
            await Share.share({
                message: `${treeLabel(tree)} (${tree.displayId ?? tree.qrCode}) at ${tree.farm}. `
                    + `Scan to view its full traceability record.`,
            })
        } catch {
            setQrNotice("Couldn't open the share sheet.")
        }
    }

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader
                title={tree.displayId ?? treeLabel(tree)}
                left="back"
                variant="appBar"
                onLeftPress={() => navigation.goBack()}
                // In the bar, like Edit on Farm details, so it is in reach from
                // anywhere on this long page
                right={canEdit ? (
                    // Both in the bar, never scrolled away; Delete still confirms
                    <View style={farmDetailsStyles.barActions}>
                        <DeleteBarAction label="Delete tree" onPress={handleDeletePress} busy={deleting} />
                        <Pressable
                            onPress={handleEditPress}
                            disabled={deleting}
                            style={farmDetailsStyles.barAction}
                            accessibilityRole="button"
                            accessibilityLabel="Edit tree"
                        >
                            <MaterialDesignIcons name="pencil-outline" size={20} color={COLORS.rdPrimary} />
                            {!largeFont && <Text style={farmDetailsStyles.barActionLabel}>Edit</Text>}
                        </Pressable>
                    </View>
                ) : undefined}
            />

            <ScrollView contentContainerStyle={[heroStyles.body, { paddingBottom: 16 + bottomSpace }]}>
                {!tree.displayId && treeIdLabel(tree) && <Text style={roasterStyles.bodySecondary}>{treeIdLabel(tree)}</Text>}
                {treeNameLine(tree) && <Text style={roasterStyles.titleSmall} accessibilityRole="header">{treeNameLine(tree)}</Text>}
                {/* Where the user is looking after tapping Delete in the bar */}
                {deleteError && <Text style={styles.deleteError}>{deleteError}</Text>}
                {pending && isFarmOwner() && (
                    <PendingNotice state={pending} noun="tree" onDiscard={handleDiscardPending} discarding={discarding} />
                )}

                <View
                    style={heroStyles.hero}
                    onLayout={(event: LayoutChangeEvent) => setHeroWidth(event.nativeEvent.layout.width)}
                >
                    {heroWidth > 0 && (
                        <ScrollView
                            ref={photoPagerRef}
                            horizontal
                            pagingEnabled
                            nestedScrollEnabled
                            showsHorizontalScrollIndicator={false}
                            onMomentumScrollEnd={handlePhotoSwipeEnd}
                            accessibilityLabel="Tree and leaf photos, swipe to change"
                        >
                            {photoPages.map(({ which, source }) => (
                                <View key={which} style={[heroStyles.heroPage, { width: heroWidth }]}>
                                    {source && !failedPhotos.includes(source.uri) ? (
                                        <Pressable
                                            onPress={() => setViewerOpen(true)}
                                            style={heroStyles.heroImage}
                                            accessibilityRole="imagebutton"
                                            accessibilityLabel={`View the ${which} photo full size`}
                                        >
                                            <Image
                                                source={source}
                                                style={heroStyles.heroImage}
                                                onError={() => setFailedPhotos((failed) => [...failed, source.uri])}
                                            />
                                        </Pressable>
                                    ) : (
                                        <View style={heroStyles.heroPlaceholder}>
                                            <MaterialDesignIcons name="pine-tree" size={40} color={COLORS.rdTextSecondary} />
                                        </View>
                                    )}
                                </View>
                            ))}
                        </ScrollView>
                    )}

                    <View style={[heroStyles.varietyBadge, { backgroundColor: isArabica ? COLORS.rdArabicaContainer : COLORS.rdRobustaContainer }]}>
                        <View style={[heroStyles.varietyLetter, { backgroundColor: isArabica ? COLORS.rdArabica : COLORS.rdRobusta }]}>
                            <Text style={heroStyles.varietyLetterLabel}>{isArabica ? 'A' : 'R'}</Text>
                        </View>
                        <Text style={heroStyles.varietyLabel}>{isArabica ? 'Arabica' : 'Robusta'}</Text>
                    </View>

                    <View style={heroStyles.chips}>
                        {(['tree', 'leaf'] as const).map((which) => {
                            const selected = activePhoto === which
                            return (
                                <Pressable
                                    key={which}
                                    onPress={() => showPhoto(which)}
                                    // 32dp chips, 48dp to the finger (QA 2026-11-09, U5)
                                    hitSlop={8}
                                    style={[heroStyles.chip, selected ? heroStyles.chipSelected : heroStyles.chipUnselected]}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected }}
                                >
                                    {selected && <MaterialDesignIcons name="check" size={18} color={COLORS.rdOnPrimaryContainer} />}
                                    <Text style={heroStyles.chipLabel}>{which === 'tree' ? 'Tree photo' : 'Leaf photo'}</Text>
                                </Pressable>
                            )
                        })}
                    </View>

                    {/* The photos swipe, which nothing else hints at */}
                    {heroWidth > 0 && (activePhoto === 'tree'
                        ? <SwipeHintArrow side="right" target="leaf" onPress={() => showPhoto('leaf')} />
                        : <SwipeHintArrow side="left" target="tree" onPress={() => showPhoto('tree')} />)}
                </View>

                <TreePhotoViewer
                    visible={viewerOpen}
                    photos={photoPages}
                    initialIndex={activePhoto === 'tree' ? 0 : 1}
                    onClose={() => setViewerOpen(false)}
                    onIndexChange={handleViewerIndexChange}
                />

                {/* The tree's QR tag: the code, its ID, and ways to get it onto paper */}
                {tree.qrCode && (
                    <View style={roasterStyles.card}>
                        <View style={styles.qrRow}>
                            <QRCode value={tree.qrCode} size={QR_SIZE} />
                            <View style={styles.qrText}>
                                <Text style={roasterStyles.sectionLabel}>QR code</Text>
                                {/* An ID never breaks across lines: on a narrow phone with a large
                                    font it shrinks a little instead */}
                                <Text style={styles.qrId} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{tree.displayId ?? tree.qrCode}</Text>
                                <Text style={roasterStyles.bodySecondary}>Scan to open this tree's record</Text>
                            </View>
                        </View>

                        <View style={styles.qrActions}>
                            <Pressable style={styles.qrAction} onPress={handleSaveQrPress} disabled={savingQr} accessibilityRole="button" accessibilityLabel="Save QR code">
                                <MaterialDesignIcons name="tray-arrow-down" size={20} color={COLORS.rdPrimary} />
                                <Text style={styles.qrActionLabel}>{savingQr ? 'Saving…' : 'Save QR'}</Text>
                            </Pressable>
                            <Pressable style={styles.qrAction} onPress={handleShareQrPress} accessibilityRole="button" accessibilityLabel="Share QR code">
                                <MaterialDesignIcons name="share-variant-outline" size={20} color={COLORS.rdPrimary} />
                                <Text style={styles.qrActionLabel}>Share</Text>
                            </Pressable>
                        </View>

                        {qrNotice && <Text style={styles.qrNotice}>{qrNotice}</Text>}
                    </View>
                )}

                <View style={roasterStyles.card}>
                    <FactRow
                        label="GPS coordinates"
                        value={formatCoordinates(tree.coordinates)}
                        rule={false}
                        valueStyle={styles.gpsValue}
                    />
                    {tree.address ? <FactRow label="Address" value={tree.address} /> : null}
                    <FactRow label="Farm" value={farmLabel} />
                    <FactRow label="Date planted" value={tree.datePlanted ? formatDate(tree.datePlanted) : 'Not known'} />
                    <FactRow label="Date documented" value={formatDate(tree.dateDocumented)} />
                    <FactRow
                        label="Leaf photo attributes"
                        value={tree.leafAttributes?.length ? leafAttributeLabels(tree.leafAttributes) : 'None recorded'}
                    />
                    {treeTraitFacts(tree).map((fact) => (
                        <FactRow key={fact.label} label={fact.label} value={fact.value} />
                    ))}
                </View>

            </ScrollView>

            {/* What Save QR captures: never seen, parked far off-screen at print size */}
            {tree.qrCode && (
                <View style={styles.qrExportHost} pointerEvents="none">
                    <QRCode
                        value={tree.qrCode}
                        size={QR_EXPORT_SIZE}
                        quietZone={QR_EXPORT_MARGIN}
                        backgroundColor="white"
                        getRef={(svg) => { exportQrRef.current = svg }}
                    />
                </View>
            )}
        </View>
    )
}
