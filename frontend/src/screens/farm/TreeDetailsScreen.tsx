import { Image, Pressable, ScrollView, Share, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useState } from "react";
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import QRCode from 'react-native-qrcode-svg';
import { CoffeeTree } from "../../types/GISTypes";
import { RootStackParams } from "../../types/navigationTypes";
import ScreenHeader from "../../components/common/ScreenHeader";
import { formatDate } from "../../utils/dateFormatter";
import { formatCoordinates } from "../../utils/coordinatesFormatter";
import { photoSource } from "../../services/photos/photoStorage";
import { COLORS } from "../../styles/theme";
import { treeDetailsScreenStyles as styles } from "../../styles/farm/treeDetailsScreenStyle";

const QR_SIZE = 168

const SAVE_UNAVAILABLE = 'Saving the code as an image is not available yet. Share it instead.'

/**
 * The pill has to carry the tree's real condition. Drawing every tree in the
 * healthy green makes a diseased record look fine at a glance, which is a
 * silent misreport rather than a cosmetic slip.
 */
type TreeDetailsNav = StackNavigationProp<RootStackParams, 'TreeDetails'>;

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

    const navigation = useNavigation<TreeDetailsNav>();
    const route = useRoute<RouteProp<RootStackParams, 'TreeDetails'>>()
    const { tree } = route.params;

    const [activePhoto, setActivePhoto] = useState<'tree' | 'leaf'>('tree');
    const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
    const [qrNotice, setQrNotice] = useState<string | null>(null);

    const isArabica = tree.coffeeType === 'arabica';
    const photo = photoSource(activePhoto === 'tree' ? tree.treePhotoUrl : tree.leafPhotoUrl);
    // A photo that won't load (offline, Dropbox down) shows the placeholder, not a blank hero
    const showPhoto = photo && failedPhoto !== photo.uri;
    const healthColor = healthTint(tree.healthStatus);

    function handleEditPress() {
        navigation.navigate('TreeForm', { tree })
    }

    // TODO: wire up actual delete logic
    function handleDeletePress() {

    }

    /**
     * TODO saving the QR as an image needs a view-capture library; until one is
     * added this says so rather than pretending to have saved a file.
     */
    function handleSaveQrPress() {
        setQrNotice(SAVE_UNAVAILABLE)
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
                right={
                    <Pressable
                        onPress={handleEditPress}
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
                            <Pressable style={styles.qrAction} onPress={handleSaveQrPress}>
                                <MaterialDesignIcons
                                    name={'tray-arrow-down' as never}
                                    size={18}
                                    color={COLORS.arabicaGreen}
                                />
                                <Text style={styles.qrActionLabel}>Save QR</Text>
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
                    // Disabled for the same reason as Edit: handleDeletePress is
                    // still empty, and a dead delete button is worse than a
                    // visibly unavailable one.
                    disabled
                    style={styles.deleteButton}
                >
                    <MaterialDesignIcons name={'trash-can-outline' as never} size={16} color={COLORS.dangerInk} />
                    <Text style={styles.deleteButtonLabel}>Delete Tree Record</Text>
                </Pressable>
            </ScrollView>
        </View>
    )
}
