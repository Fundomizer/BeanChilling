import { ScrollView, Text, View } from 'react-native';
import { useCallback } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ActionBar, { TAB_SCAN_RISE } from '../../components/common/ActionBar';
import ActionButton from '../../components/common/ActionButton';
import AsyncState from '../../components/common/AsyncState';
import EmptyState from '../../components/common/EmptyState';
import ScreenHeader from '../../components/common/ScreenHeader';
import RoasterFarmCard from '../../components/farm/RoasterFarmCard';
import FarmsMapPreview from '../../components/roaster/FarmsMapPreview';
import { useFarms } from '../../hooks/useFarms';
import { isFarmOwner } from '../../services/auth/session';
import { RootStackParams } from '../../types/navigationTypes';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { farmScreenStyles as styles } from '../../styles/farm/farmScreenStyle';
import CardGrid from '../../components/common/CardGrid';
import OwnerFarmCard from '../../components/farm/OwnerFarmCard';
import { useOwnerFarms } from '../../hooks/useOwnerFarms';
import { useTreesToConfirm } from '../../hooks/useTreesToConfirm';
import TreesToConfirmRow from '../../components/trees/TreesToConfirmRow';

type FarmNav = StackNavigationProp<RootStackParams>;

/**
 * Your farms (Figma 579:1157, Nov 12): each of the owner's farms as a card
 * with its map, trees by variety and each variety's harvest against its
 * estimate, and "Add farm". A worker sees the farms as plain cards.
 */
export default function FarmScreen() {
    return isFarmOwner() ? <OwnerFarmsScreen /> : <SharedFarmsScreen />
}

function OwnerFarmsScreen() {
    const navigation = useNavigation<FarmNav>()
    const { data, loading, error, reload } = useOwnerFarms()
    // Its own request, so a slow tree list never holds up the farm cards
    const toConfirm = useTreesToConfirm()
    const reloadToConfirm = toConfirm.reload
    useFocusEffect(useCallback(() => { reload(); reloadToConfirm() }, [reload, reloadToConfirm]))
    const farms = data?.farms ?? []
    const unconfirmed = toConfirm.data?.trees.length ?? 0

    return (
        <View style={roasterStyles.screen}>
            <ScrollView contentContainerStyle={styles.body}>
                <View>
                    <Text style={styles.title}>Your farms</Text>
                    {farms.length > 0 && (
                        <Text style={styles.subtitle}>
                            {`${farms.length} ${farms.length === 1 ? 'farm' : 'farms'} · tap a farm to see its trees and harvests`}
                        </Text>
                    )}
                </View>
                {/* Only while some trees still have only an AI guess (Figma 667:2432) */}
                {unconfirmed > 0 && (
                    <TreesToConfirmRow count={unconfirmed} onPress={() => navigation.navigate('TreesToConfirm')} />
                )}
                <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                    {farms.length === 0 && (
                        <View style={roasterStyles.card}>
                            <EmptyState
                                title="No farms yet"
                                detail="Add your first farm, then map its trees and log its harvests."
                                actions={[{ label: 'Add a farm', onPress: () => navigation.navigate('FarmSetup', {}) }]}
                            />
                        </View>
                    )}
                    <CardGrid>
                        {farms.map((entry) => (
                            <OwnerFarmCard
                                key={entry.farm.id}
                                entry={entry}
                                records={data?.records ?? []}
                                onOpenFarm={() => navigation.navigate('FarmDetails', { farmId: entry.farm.id })}
                                onOpenMap={() => navigation.navigate('ViewMap', { farmId: entry.farm.id })}
                                onHowEstimated={() => navigation.navigate('HowEstimated', { farmId: entry.farm.id })}
                                onAddPastHarvest={() => navigation.navigate('HarvestForm', { harvestId: '', farmId: entry.farm.id, pastSeason: true })}
                            />
                        ))}
                    </CardGrid>
                </AsyncState>
            </ScrollView>

            {/* Fixed above the tab bar like Home's and Harvest's actions */}
            <ActionBar bottomSpace={TAB_SCAN_RISE}>
                <ActionButton label="Add farm" icon="plus" tone="brand" shape="pill" height={56} onPress={() => navigation.navigate('FarmSetup', {})} />
            </ActionBar>
        </View>
    )
}

function SharedFarmsScreen() {
    const navigation = useNavigation<FarmNav>()
    const { data, loading, error, reload } = useFarms()
    const canEdit = isFarmOwner()

    // The form opens on top of this screen, so coming back would otherwise
    // show the list as it was before the edit
    useFocusEffect(
        useCallback(() => {
            reload()
        }, [reload]),
    )

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title={canEdit ? 'My farms' : 'Farms'} left="none" variant="appBar" />
            <ScrollView contentContainerStyle={styles.body}>
                <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                    {(data ?? []).length > 0 && (
                        <FarmsMapPreview farms={data ?? []} onViewMap={() => navigation.navigate('GuestFarmsMap')} />
                    )}
                    {(data ?? []).length === 0 && (
                        <View style={roasterStyles.card}>
                            <EmptyState
                                title="No farms yet"
                                detail={canEdit
                                    ? 'Add your first farm, then map its trees and log its harvests.'
                                    : 'Farms the owner adds show here.'}
                                actions={canEdit ? [{ label: 'Add a farm', onPress: () => navigation.navigate('FarmSetup', {}) }] : undefined}
                            />
                        </View>
                    )}
                    <CardGrid>
                        {(data ?? []).map((farm) => (
                            <RoasterFarmCard
                                key={farm.id}
                                farm={farm}
                                showTrees={false}
                                onPress={() => navigation.navigate('FarmDetails', { farmId: farm.id })}
                            />
                        ))}
                    </CardGrid>
                </AsyncState>
            </ScrollView>

            {/* Fixed above the tab bar like Home's and Harvest's actions */}
            {canEdit && (
                <ActionBar bottomSpace={TAB_SCAN_RISE}>
                    <ActionButton
                        label="Add farm"
                        icon="plus"
                        tone="brand"
                        shape="pill"
                        height={48}
                        onPress={() => navigation.navigate('FarmSetup', {})}
                    />
                </ActionBar>
            )}
        </View>
    )
}
