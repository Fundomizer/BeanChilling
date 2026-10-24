import { Image, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, Share, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useRef, useState } from "react";
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import QRCode from 'react-native-qrcode-svg';
import { CoffeeTree } from "../../types/GISTypes";
import { RootStackParams } from "../../types/navigationTypes";
import ScreenHeader from "../../components/common/ScreenHeader";
import PendingNotice from "../../components/common/PendingNotice";
import TreePhotoViewer from "../../components/farm/TreePhotoViewer";
import SwipeHintArrow from "../../components/farm/SwipeHintArrow";
import { formatDate } from "../../utils/dateFormatter";
import { treeAge } from "../../utils/treeAge";
import { formatCoordinates } from "../../utils/coordinatesFormatter";
import { photoSource } from "../../services/photos/photoStorage";
import { deleteCoffeeTree } from "../../services/gis/getCoffeeMarkers";
import { isFarmOwner } from "../../services/auth/session";
import { LEAF_ATTRIBUTES, LeafAttribute } from "../../constants/leafAttributes";
import { saveQrImage } from "../../services/qr/saveQrImage";
import { useBottomSafeSpace } from "../../hooks/useBottomSafeSpace";
import { describeApiError } from "../../utils/apiErrorMessage";
import { confirmDestructive } from "../../utils/confirmDestructive";
import { discardChange, pendingChangeFor } from "../../services/offline/sync";
import { fileUri } from "../../services/offline/photoFiles";
import { COLORS } from "../../styles/theme";
import { treeDetailsScreenStyles as styles } from "../../styles/farm/treeDetailsScreenStyle";

const QR_SIZE = 168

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
                ? `"${tree.name}" hasn't been uploaded, so discarding it loses it for good, photos included.`
                : "Your change to this tree hasn't been uploaded, so it goes back to how it was last saved.",
            confirmLabel: 'Discard',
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
            title: `Delete "${tree.name}"?`,
            message: `Its record will be removed from ${tree.farm}, and its QR code (${tree.qrCode}) `
                + `will no longer open anything, including any printed copy. This can't be undone.`,
            confirmLabel: 'Delete tree',
        });
        if (!confirmed) return;

        setDeleting(true);
        setDeleteError(null);
        try {
            await deleteCoffeeTree(tree);
            navigation.goBack();
        } catch (cause) {
            setDeleteError(describeApiError(cause, {}, 'Could not delete this tree. Try again.'));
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
                setQrNotice('Could not save the code as an image. You can still share it.')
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
                message: `${tree.name} (${tree.qrCode}) at ${tree.farm}. `
                    + `Scan to view its full traceability record.`,
            })
        } catch {
            setQrNotice('Could not open the share sheet.')
        }
    }

    return (
        <View style={styles.screen}>
            <ScreenHeader
                title={tree.name}
                left="back"
                onLeftPress={() => navigation.goBack()}
            />

            <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: styles.scrollContent.paddingBottom + bottomSpace }]}>
                {pending && isFarmOwner() && (
                    <View style={styles.pendingNotice}>
                        <PendingNotice state={pending} noun="tree" onDiscard={handleDiscardPending} discarding={discarding} />
                    </View>
                )}


                <View
                    style={styles.heroWrapper}
                    onLayout={(event: LayoutChangeEvent) => setHeroWidth(event.nativeEvent.layout.width)}
                >
                    {heroWidth > 0 ? (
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
                                <View key={which} style={{ width: heroWidth, height: '100%' }}>
                                    {source && !failedPhotos.includes(source.uri) ? (
                                        <Pressable
                                            onPress={() => setViewerOpen(true)}
                                            style={styles.heroImage}
                                            accessibilityRole="imagebutton"
                                            accessibilityLabel={`View the ${which} photo full size`}
                                        >
                                            <Image
                                                source={source}
                                                style={styles.heroImage}
                                                onError={() => setFailedPhotos((failed) => [...failed, source.uri])}
                                            />
                                        </Pressable>
                                    ) : (
                                        <View style={styles.heroPlaceholder} />
                                    )}
                                </View>
                            ))}
                        </ScrollView>
                    ) : (
                        <View style={styles.heroPlaceholder} />
                    )}

                    <View style={[styles.typeBadge, isArabica ? styles.typeBadgeArabica : styles.typeBadgeRobusta]}>
                        <Text style={styles.typeBadgeLabel}>
                            {isArabica ? 'Arabica' : 'Robusta'}
                        </Text>
                    </View>

                    <View style={styles.photoToggleRow}>
                        <Pressable
                            onPress={() => showPhoto('tree')}
                            style={[styles.toggle, activePhoto === 'tree' ? styles.toggleSelected : styles.toggleUnselected]}
                        >
                            <Text style={[styles.toggleLabel, activePhoto === 'tree' ? styles.toggleLabelSelected : styles.toggleLabelUnselected]}>
                                Tree
                            </Text>
                        </Pressable>
                        <Pressable
                            onPress={() => showPhoto('leaf')}
                            style={[styles.toggle, activePhoto === 'leaf' ? styles.toggleSelected : styles.toggleUnselected]}
                        >
                            <Text style={[styles.toggleLabel, activePhoto === 'leaf' ? styles.toggleLabelSelected : styles.toggleLabelUnselected]}>
                                Leaf
                            </Text>
                        </Pressable>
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

                {/* QR code card: the tree's identity, sized to be scanned */}
                {tree.qrCode && (
                    <View style={styles.qrCard}>
                        <View style={styles.qrBody}>
                            <Text style={styles.qrLabel}>Assigned QR Code</Text>

                            <View style={styles.qrFrame}>
                                <QRCode value={tree.qrCode} size={QR_SIZE} />
                            </View>

                            <Text style={styles.qrValue}>{tree.qrCode}</Text>
                            <Text style={styles.qrCaption}>
                                Scan to view full tree traceability record
                            </Text>
                        </View>

                        <View style={styles.qrActions}>
                            <Pressable style={styles.qrAction} onPress={handleSaveQrPress} disabled={savingQr}>
                                <MaterialDesignIcons
                                    name={'tray-arrow-down' as never}
                                    size={18}
                                    color={COLORS.arabicaGreen}
                                />
                                <Text style={styles.qrActionLabel}>{savingQr ? 'Saving...' : 'Save QR'}</Text>
                            </Pressable>

                            <View style={styles.qrActionDivider} />

                            <Pressable style={styles.qrAction} onPress={handleShareQrPress}>
                                <MaterialDesignIcons
                                    name={'share-variant-outline' as never}
                                    size={18}
                                    color={COLORS.arabicaGreen}
                                />
                                <Text style={styles.qrActionLabel}>Share</Text>
                            </Pressable>
                        </View>

                        {qrNotice && <Text style={styles.qrNotice}>{qrNotice}</Text>}
                    </View>
                )}

                {/* Info card */}
                <View style={styles.infoCard}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>GPS Coordinates</Text>
                        <Text style={styles.infoValueMonospace}>{formatCoordinates(tree.coordinates)}</Text>
                    </View>

                    {tree.address && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Address</Text>
                            <Text style={styles.infoValue}>{tree.address}</Text>
                        </View>
                    )}

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Farm</Text>
                        <Text style={styles.infoValue}>{tree.farm}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Date Planted</Text>
                        <Text style={styles.infoValue}>{formatDate(tree.datePlanted)}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Date Documented</Text>
                        <Text style={styles.infoValue}>{formatDate(tree.dateDocumented)}</Text>
                    </View>

                    {tree.leafAttributes && tree.leafAttributes.length > 0 && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Leaf Attributes</Text>
                            <Text style={[styles.infoValue, styles.infoValueWrapping]}>
                                {leafAttributeLabels(tree.leafAttributes)}
                            </Text>
                        </View>
                    )}

                    <View style={styles.infoRowLast}>
                        <Text style={styles.infoLabel}>Tree Age</Text>
                        {/* Worked out here rather than shown as the server sent it: the server's
                            text is frozen when the tree is fetched or saved offline */}
                        <Text style={styles.infoValue}>{treeAge(tree.datePlanted)}</Text>
                    </View>
                </View>

                {/* Edit and Delete, in that order: the top-right corner is the
                    hardest place to reach one-handed, and Edit is used far more
                    often than Delete. Delete still confirms before it fires. */}
                {canEdit && (
                    <Pressable
                        onPress={handleEditPress}
                        disabled={deleting}
                        style={styles.editRecordButton}
                    >
                        <MaterialDesignIcons name={'pencil-outline' as never} size={16} color={COLORS.inkText} />
                        <Text style={styles.editRecordButtonLabel}>Edit Tree Record</Text>
                    </Pressable>
                )}

                {canEdit && (
                    <Pressable
                        onPress={handleDeletePress}
                        disabled={deleting}
                        style={styles.deleteButton}
                    >
                        <MaterialDesignIcons name={'trash-can-outline' as never} size={16} color={COLORS.dangerInk} />
                        <Text style={styles.deleteButtonLabel}>
                            {deleting ? 'Deleting...' : 'Delete Tree Record'}
                        </Text>
                    </Pressable>
                )}
                {deleteError && (
                    <Text style={[styles.deleteButtonLabel, { textAlign: 'center', marginTop: 8 }]}>
                        {deleteError}
                    </Text>
                )}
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
