import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import ActionButton from '../../components/common/ActionButton';
import ScreenHeader from '../../components/common/ScreenHeader';
import { InfoGroup, InfoRow } from '@/components/forms/InfoGroup';
import { formatCoordinates } from '@/utils/coordinatesFormatter';
import { RootStackParams } from '../../types/navigationTypes';
import { useGuestFarm } from '@/hooks/useFarm';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import AsyncState from '@/components/common/AsyncState';
import { getLocality } from '@/utils/getLocality';
import { useBottomSafeSpace } from '@/hooks/useBottomSafeSpace';

type FarmDetailsRoute = RouteProp<RootStackParams, 'GuestFarmDetails'>;
type FarmDetailsNav = StackNavigationProp<RootStackParams, 'GuestFarmDetails'>;

/**
 * Read-only farm summary for the guest (roaster) side.
 */
export default function GuestFarmDetailsScreen() {
    const bottomSpace = useBottomSafeSpace();
    const navigation = useNavigation<FarmDetailsNav>();
    const { farmId } = useRoute<FarmDetailsRoute>().params;

    const { data: farm, loading, error } = useGuestFarm(farmId)


    function handleViewMap() {
        navigation.navigate('ViewMap', { farmId });
    }

    return (
        <View style={[styles.screen, { paddingBottom: bottomSpace }]}
        >
            <ScreenHeader
                title="Farm details"
                left="back"
                onLeftPress={() => navigation.goBack()}
            />
            <AsyncState
                loading={loading}
                error={error}
            >
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    {farm ?
                        (<>
                            <View style={styles.titleBlock}>
                                <Text style={styles.farmName}>{farm.name}</Text>
                                <Text style={styles.locality}>{farm.address ? getLocality(farm.address) : "No address set"}</Text>
                            </View>

                            <InfoGroup title="Farm information">
                                <InfoRow label="Address" value={farm.address ? farm.address : "No address set"} />
                                {farm.coordinates && (
                                    <InfoRow
                                        label="Coordinates"
                                        value={formatCoordinates(farm.coordinates)}
                                        monospace
                                        icon={<MaterialDesignIcons name='map-outline' size={24} />}
                                    />
                                )}

                                <InfoRow label="Total trees" value={farm.treeCount} />
                                <InfoRow label="Arabica" value={farm.arabicaCount} />
                                <InfoRow label="Robusta" value={farm.robustaCount} />
                            </InfoGroup>

                            <InfoGroup title="Owner & contact">
                                <InfoRow
                                    label="Farm owner"
                                    value={farm.ownerName}
                                    icon={<MaterialDesignIcons name='group' size={24} />}
                                />

                                {farm.email && (
                                    <InfoRow
                                        label="Email address"
                                        value={farm.email}
                                        icon={<MaterialDesignIcons name='mail' size={24} />}
                                    />
                                )}

                                {farm.contactNo && (
                                    <InfoRow
                                        label="Philippine contact number"
                                        value={farm.contactNo}
                                        icon={<MaterialDesignIcons name='phone' size={24} />}
                                    />
                                )}
                            </InfoGroup>
                        </>) : (
                            <View>
                                <Text>{`Could not load farm details, error: ${error}`}</Text>
                            </View>
                        )
                    }
                </ScrollView>

                <View style={styles.footer}>
                    <ActionButton label="View map" icon="map-outline" onPress={handleViewMap} />
                </View>
            </AsyncState>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#F3EEE3',
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 12,
    },
    titleBlock: {
        marginBottom: 22,
    },
    farmName: {
        fontSize: 26,
        fontWeight: '700',
        color: '#2E2B26',
    },
    locality: {
        fontSize: 14,
        color: '#8A8578',
        marginTop: 4,
    },
    footer: {
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 16,
        backgroundColor: '#F3EEE3',
    },
});