import { Eye, MapPin, SquarePen } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

export interface FarmCardProps {
    name: string;
    address: string;
    treeCount: number;
    areaHectares: number;
    arabicaCount: number;
    robustaCount: number;
    onViewMap?: () => void;
    onEdit?: () => void;
    style?: ViewStyle;
}

function AddressIcon() {
    return <MapPin
        size={13}
        color={'#8A8578'}
    />;
}

function ViewMapIcon() {
    return <Eye
        size={16}
        color={'#FFFFFF'}
    />;
}

function EditIcon() {
    return <SquarePen
        size={16}
        color={'#FFFFFF'}
    />;
}

export default function FarmCard({
    name,
    address,
    treeCount,
    areaHectares,
    arabicaCount,
    robustaCount,
    onViewMap,
    onEdit,
    style,
}: FarmCardProps) {
    return (
        <Card style={style} contentStyle={styles.cardContent} mode="outlined">
            {/* Header */}
            <Text style={styles.name} numberOfLines={1}>
                {name}
            </Text>
            <View style={styles.addressRow}>
                <AddressIcon />
                <Text style={styles.address} numberOfLines={1}>
                    {address}
                </Text>
            </View>

            <View style={styles.divider} />

            {/* Stats */}
            <View style={styles.statsRow}>
                <View style={styles.statItem}>
                    <Text style={styles.statValueNeutral} numberOfLines={1}>
                        {treeCount}
                    </Text>
                    <Text style={styles.statLabel}>Trees</Text>
                </View>

                <View style={styles.statItem}>
                    <Text style={styles.statValueNeutral} numberOfLines={1}>
                        {areaHectares} ha
                    </Text>
                    <Text style={styles.statLabel}>Area</Text>
                </View>

                <View style={styles.statItem}>
                    <Text style={styles.statValueArabica} numberOfLines={1}>
                        {arabicaCount}
                    </Text>
                    <Text style={styles.statLabel}>Arabica</Text>
                </View>

                <View style={styles.statItem}>
                    <Text style={styles.statValueRobusta} numberOfLines={1}>
                        {robustaCount}
                    </Text>
                    <Text style={styles.statLabel}>Robusta</Text>
                </View>
            </View>

            {/* Actions */}
            <View style={styles.actionsRow}>
                <Button
                    mode="contained"
                    icon={ViewMapIcon}
                    onPress={onViewMap}
                    style={styles.viewMapButton}
                    contentStyle={styles.buttonContent}
                    labelStyle={styles.viewMapLabel}
                    buttonColor={undefined}
                >
                    View Map
                </Button>

                <Button
                    mode="contained"
                    icon={EditIcon}
                    onPress={onEdit}
                    style={styles.editButton}
                    contentStyle={styles.buttonContent}
                    labelStyle={styles.editLabel}
                    buttonColor={undefined}
                >
                    Edit
                </Button>
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    cardContent: {
        backgroundColor: '#FBF8F2',
        borderRadius: 18,
        borderColor: '#EAE3D4',
        paddingTop: 18,
        paddingBottom: 16,
        paddingHorizontal: 18,
    },
    name: {
        fontSize: 18,
        fontWeight: '700',
        color: '#2E2B26',
        marginBottom: 4,
    },
    addressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 14,
    },
    address: {
        fontSize: 13,
        color: '#8A8578',
        flexShrink: 1,
    },
    divider: {
        height: 1,
        backgroundColor: '#EAE3D4',
        marginBottom: 14,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 18,
    },
    statItem: {
        alignItems: 'flex-start',
    },
    statValueNeutral: {
        fontSize: 20,
        fontWeight: '700',
        color: '#2E2B26',
        marginBottom: 2,
    },
    statValueArabica: {
        fontSize: 20,
        fontWeight: '700',
        color: '#4C7A57',
        marginBottom: 2,
    },
    statValueRobusta: {
        fontSize: 20,
        fontWeight: '700',
        color: '#B5651D',
        marginBottom: 2,
    },
    statLabel: {
        fontSize: 11,
        color: '#A39D8C',
        letterSpacing: 0.2,
    },
    actionsRow: {
        flexDirection: 'row',
        gap: 10,
    },
    buttonContent: {
        paddingVertical: 4,
    },
    viewMapButton: {
        flex: 1,
        borderRadius: 24,
        backgroundColor: '#3C5A45',
    },
    editButton: {
        flex: 1,
        borderRadius: 24,
        backgroundColor: '#7A3B36',
    },
    viewMapLabel: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
    editLabel: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
});