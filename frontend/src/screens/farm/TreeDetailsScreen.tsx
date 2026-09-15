import { ScrollView, View, Image, Pressable, StyleSheet } from "react-native";
import { Text } from "react-native-paper";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useState } from "react";
import {
    SquarePen,
    QrCode,
    Share2,
    Circle,
    Trash2,
} from "lucide-react-native";
import { RootStackParams } from "../../types/navigationTypes";
import ScreenHeader from "../../components/common/ScreenHeader";

function formatCoordinates([lng, lat]: [number, number]): string {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}°${latDir} ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

function formatDate(isoDate: string): string {
    return new Date(isoDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });
}

export default function TreeDetailsScreen() {

    const navigation = useNavigation();
    const route = useRoute<RouteProp<RootStackParams, 'TreeDetails'>>()
    const { tree } = route.params;

    const [activePhoto, setActivePhoto] = useState<'tree' | 'leaf'>('tree');

    const isArabica = tree.coffeeType === 'arabica';
    const photoUri = activePhoto === 'tree' ? tree.treePhotoUri : tree.leafPhotoUri;

    // TODO: wire up actual edit logic
    function handleEditPress() {

    }

    // TODO: wire up actual delete logic
    function handleDeletePress() {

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
                    <Pressable onPress={handleEditPress} style={styles.editButton}>
                        <SquarePen size={14} color="#2E2B26" />
                        <Text style={styles.editButtonLabel}>Edit</Text>
                    </Pressable>
                }
            />

            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Hero image for placeholders 
                    TODO add proper logic here for the images later on
                */}
                <View style={styles.heroWrapper}>
                    {photoUri ? (
                        <Image source={{ uri: photoUri }} style={styles.heroImage} />
                    ) : (
                        <View style={styles.heroPlaceholder} />
                    )}

                    <View style={isArabica ? styles.typeBadgeArabica : styles.typeBadgeRobusta}>
                        <Text style={styles.typeBadgeLabel}>
                            {isArabica ? 'Arabica' : 'Robusta'}
                        </Text>
                    </View>

                    <View style={styles.photoToggleRow}>
                        <Pressable
                            onPress={() => setActivePhoto('tree')}
                            style={activePhoto === 'tree' ? styles.toggleSelected : styles.toggleUnselected}
                        >
                            <Text style={activePhoto === 'tree' ? styles.toggleLabelSelected : styles.toggleLabelUnselected}>
                                Tree
                            </Text>
                        </Pressable>
                        <Pressable
                            onPress={() => setActivePhoto('leaf')}
                            style={activePhoto === 'leaf' ? styles.toggleSelected : styles.toggleUnselected}
                        >
                            <Text style={activePhoto === 'leaf' ? styles.toggleLabelSelected : styles.toggleLabelUnselected}>
                                Leaf
                            </Text>
                        </Pressable>
                    </View>
                </View>

                {/* QR code row 
                    TODO remove the inline styling
                */}
                {tree.qrCode && (
                    <View style={styles.qrCard}>
                        <View style={styles.qrIconBox}>
                            <QrCode size={20} color="#2E2B26" />
                        </View>

                        <View style={styles.qrTextGroup}>
                            <Text style={styles.qrLabel}>Assigned QR Code</Text>
                            <Text style={styles.qrValue}>{tree.qrCode}</Text>
                        </View>

                        <Pressable onPress={handleShareQrPress} style={styles.shareButton}>
                            <Share2 size={13} color="#2E2B26" />
                            <Text style={styles.shareButtonLabel}>Share</Text>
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
                        <Text style={styles.infoValue}>{formatDate(tree.datePlanted.toLocaleTimeString())}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Date Documented</Text>
                        <Text style={styles.infoValue}>{formatDate(tree.dateDocumented.toLocaleDateString())}</Text>
                    </View>

                    <View style={styles.infoRowLast}>
                        <Text style={styles.infoLabel}>Tree Age</Text>
                        <Text style={styles.infoValue}>{tree.treeAge}</Text>
                    </View>
                </View>

                {/* Health status 
                    TODO remove the inline styling
                */}
                {tree.healthStatus && (
                    <>
                        <Text style={styles.sectionLabel}>Health Status</Text>
                        <View style={styles.healthBadge}>
                            <Circle size={8} color="#4C7A57" fill="#4C7A57" />
                            <Text style={styles.healthBadgeLabel}>{tree.healthStatus}</Text>
                        </View>
                    </>
                )}

                {/* Notes */}
                <Text style={styles.sectionLabel}>Notes</Text>
                <View style={styles.notesBox}>
                    <Text style={styles.notesText}>{tree.notes || 'No notes recorded.'}</Text>
                </View>

                {/* Delete 
                TODO remove the inline styling  
                */}
                <Pressable onPress={handleDeletePress} style={styles.deleteButton}>
                    <Trash2 size={16} color="#B23B2E" />
                    <Text style={styles.deleteButtonLabel}>Delete Tree Record</Text>
                </Pressable>
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#FBF8F2',
    },
    scrollContent: {
        paddingBottom: 32,
    },
    editRow: {
        alignItems: 'flex-end',
        paddingHorizontal: 16,
        marginTop: -44, // pulls the button up into the header row — adjust to match your ScreenHeader's height
        marginBottom: 8,
    },
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#EFE9DA',
        borderRadius: 16,
        paddingVertical: 7,
        paddingHorizontal: 12,
    },
    editButtonLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#2E2B26',
    },
    heroWrapper: {
        marginHorizontal: 16,
        borderRadius: 18,
        overflow: 'hidden',
        height: 210,
    },
    heroImage: {
        width: '100%',
        height: '100%',
    },
    heroPlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: '#DDD6C4',
    },
    typeBadgeArabica: {
        position: 'absolute',
        top: 12,
        left: 12,
        backgroundColor: '#4C7A57',
        borderRadius: 14,
        paddingVertical: 5,
        paddingHorizontal: 12,
    },
    typeBadgeRobusta: {
        position: 'absolute',
        top: 12,
        left: 12,
        backgroundColor: '#B5651D',
        borderRadius: 14,
        paddingVertical: 5,
        paddingHorizontal: 12,
    },
    typeBadgeLabel: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
    },
    photoToggleRow: {
        position: 'absolute',
        bottom: 12,
        alignSelf: 'center',
        flexDirection: 'row',
        gap: 8,
    },
    toggleSelected: {
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        paddingVertical: 6,
        paddingHorizontal: 16,
    },
    toggleUnselected: {
        backgroundColor: 'rgba(20, 24, 20, 0.45)',
        borderRadius: 14,
        paddingVertical: 6,
        paddingHorizontal: 16,
    },
    toggleLabelSelected: {
        color: '#2E2B26',
        fontSize: 13,
        fontWeight: '700',
    },
    toggleLabelUnselected: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '600',
    },
    qrCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EFE9DA',
        borderRadius: 16,
        marginHorizontal: 16,
        marginTop: 16,
        padding: 12,
    },
    qrIconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#FBF8F2',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    qrTextGroup: {
        flex: 1,
    },
    qrLabel: {
        fontSize: 11,
        color: '#8A8578',
        marginBottom: 2,
    },
    qrValue: {
        fontSize: 15,
        fontWeight: '700',
        color: '#2E2B26',
    },
    shareButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#FBF8F2',
        borderRadius: 14,
        paddingVertical: 7,
        paddingHorizontal: 12,
    },
    shareButtonLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#2E2B26',
    },
    infoCard: {
        backgroundColor: '#FBF8F2',
        borderWidth: 1,
        borderColor: '#EAE3D4',
        borderRadius: 16,
        marginHorizontal: 16,
        marginTop: 16,
        paddingHorizontal: 14,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#EAE3D4',
    },
    infoRowLast: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
    },
    infoLabel: {
        fontSize: 13,
        color: '#8A8578',
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#2E2B26',
    },
    infoValueMonospace: {
        fontFamily: 'monospace',
        fontSize: 14,
        fontWeight: '700',
        color: '#4C7A57',
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8A8578',
        marginHorizontal: 16,
        marginTop: 18,
        marginBottom: 8,
    },
    healthBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        alignSelf: 'flex-start',
        backgroundColor: '#E3ECE4',
        borderRadius: 14,
        marginHorizontal: 16,
        paddingVertical: 7,
        paddingHorizontal: 14,
    },
    healthBadgeLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: '#4C7A57',
        textTransform: 'capitalize',
    },
    notesBox: {
        backgroundColor: '#EFE9DA',
        borderRadius: 14,
        marginHorizontal: 16,
        padding: 14,
    },
    notesText: {
        fontSize: 13,
        color: '#8A8578',
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#F6E4E1',
        borderWidth: 1,
        borderColor: '#E7B9B2',
        borderRadius: 24,
        marginHorizontal: 16,
        marginTop: 22,
        paddingVertical: 13,
    },
    deleteButtonLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#B23B2E',
    },
});