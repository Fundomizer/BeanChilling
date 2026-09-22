import { ScrollView, View, Image, Pressable, Text } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useState } from "react";
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import QRCode from 'react-native-qrcode-svg';
import { CoffeeTree } from "../../types/GISTypes";
import { RootStackParams } from "../../types/navigationTypes";
import ScreenHeader from "../../components/common/ScreenHeader";
import { formatDate } from "../../utils/dateFormatter";
import { formatCoordinates } from "../../utils/coordinatesFormatter";
import { photoSource } from "../../services/photos/photoStorage";
import { deleteCoffeeTree } from "../../services/gis/getCoffeeMarkers";
import { describeApiError } from "../../utils/apiErrorMessage";
import { COLORS } from "../../styles/theme";
import { treeDetailsScreenStyles as styles } from "../../styles/farm/treeDetailsScreenStyle";

/**
 * The pill has to carry the tree's real condition. Drawing every tree in the
 * healthy green makes a diseased record look fine at a glance, which is a
 * silent misreport rather than a cosmetic slip.
 */
function healthTint(status: CoffeeTree['healthStatus']) {
    switch (status) {
        case 'healthy':
            return COLORS.arabicaGreen
        case 'diseased':
            return COLORS.dangerInk
        case 'monitor':
            return COLORS.amber
        default:
            return COLORS.mutedInk
    }
}

export default function TreeDetailsScreen() {

    const navigation = useNavigation();
    const route = useRoute<RouteProp<RootStackParams, 'TreeDetails'>>()
    const { tree } = route.params;

    const [activePhoto, setActivePhoto] = useState<'tree' | 'leaf'>('tree');
    const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
    // Deleting hits the network, so a second tap while it's in flight would
    // fire the request twice -- tracked separately from a load-style error
    // since this screen has no form to fall back to on failure.
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    const isArabica = tree.coffeeType === 'arabica';
    const photo = photoSource(activePhoto === 'tree' ? tree.treePhotoUrl : tree.leafPhotoUrl);
    // A photo that won't load (offline, Dropbox down) shows the placeholder, not a blank hero
    const showPhoto = photo && failedPhoto !== photo.uri;
    const healthColor = healthTint(tree.healthStatus);

    // TODO: wire up actual edit logic -- the backend route exists
    // (PATCH /api/farms/<farmId>/coffee-trees/<id>, see saveCoffeeTree()) but
    // this screen has no edit form yet (thesis Figure 15 also has this flow
    // supporting retaking the tree/leaf photos, which needs its own design).
    function handleEditPress() {

    }

    async function handleDeletePress() {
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

    // TODO: wire up actual share logic
    function handleShareQrPress() {

    }

    return (
        <View style={styles.screen}>
            <ScreenHeader
                title={tree.name}
                left="back"
                onLeftPress={() => navigation.goBack()}
                right={
                    <Pressable
                        onPress={handleEditPress}
                        // Disabled until handleEditPress does something: a live
                        // button that swallows the tap promises an action the
                        // screen cannot perform.
                        disabled
                        style={[styles.actionButton, styles.editButton]}
                    >
                        <MaterialDesignIcons name={'pencil-outline' as never} size={14} color={COLORS.inkText} />
                        <Text style={styles.actionButtonLabel}>Edit</Text>
                    </Pressable>
                }
            />

            <ScrollView contentContainerStyle={styles.scrollContent}>

                <View style={styles.heroWrapper}>
                    {showPhoto ? (
                        <Image
                            source={photo}
                            style={styles.heroImage}
                            onError={() => setFailedPhoto(photo.uri)}
                        />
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
                            onPress={() => setActivePhoto('tree')}
                            style={[styles.toggle, activePhoto === 'tree' ? styles.toggleSelected : styles.toggleUnselected]}
                        >
                            <Text style={[styles.toggleLabel, activePhoto === 'tree' ? styles.toggleLabelSelected : styles.toggleLabelUnselected]}>
                                Tree
                            </Text>
                        </Pressable>
                        <Pressable
                            onPress={() => setActivePhoto('leaf')}
                            style={[styles.toggle, activePhoto === 'leaf' ? styles.toggleSelected : styles.toggleUnselected]}
                        >
                            <Text style={[styles.toggleLabel, activePhoto === 'leaf' ? styles.toggleLabelSelected : styles.toggleLabelUnselected]}>
                                Leaf
                            </Text>
                        </Pressable>
                    </View>
                </View>

                {/* QR code row */}
                {tree.qrCode && (
                    <View style={styles.qrCard}>
                        <View style={styles.qrIconBox}>
                            <QRCode value={tree.qrCode} size={36} />
                        </View>

                        <View style={styles.qrTextGroup}>
                            <Text style={styles.qrLabel}>Assigned QR Code</Text>
                            <Text style={styles.qrValue}>{tree.qrCode}</Text>
                        </View>

                        <Pressable
                            onPress={handleShareQrPress}
                            // Disabled for the same reason as Edit: handleShareQrPress
                            // is still empty.
                            disabled
                            style={[styles.actionButton, styles.shareButton]}
                        >
                            <MaterialDesignIcons name={'share-variant-outline' as never} size={13} color={COLORS.inkText} />
                            <Text style={styles.actionButtonLabel}>Share</Text>
                        </Pressable>
                    </View>
                )}

                {/* Info card */}
                <View style={styles.infoCard}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>GPS Coordinates</Text>
                        <Text style={styles.infoValueMonospace}>{formatCoordinates(tree.coordinates)}</Text>
                    </View>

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

                    <View style={styles.infoRowLast}>
                        <Text style={styles.infoLabel}>Tree Age</Text>
                        <Text style={styles.infoValue}>{tree.treeAge}</Text>
                    </View>
                </View>

                {/* Health status */}
                {tree.healthStatus && (
                    <>
                        <Text style={styles.sectionLabel}>Health Status</Text>
                        <View style={styles.healthBadge}>
                            <MaterialDesignIcons name={'circle' as never} size={8} color={healthColor} />
                            <Text style={[styles.healthBadgeLabel, { color: healthColor }]}>{tree.healthStatus}</Text>
                        </View>
                    </>
                )}

                {/* Notes */}
                <Text style={styles.sectionLabel}>Notes</Text>
                <View style={styles.notesBox}>
                    <Text style={styles.notesText}>{tree.notes || 'No notes recorded.'}</Text>
                </View>

                {/* Delete */}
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
                {deleteError && (
                    <Text style={[styles.deleteButtonLabel, { textAlign: 'center', marginTop: 8 }]}>
                        {deleteError}
                    </Text>
                )}
            </ScrollView>
        </View>
    )
}
