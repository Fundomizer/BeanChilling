import { ScrollView, View } from 'react-native';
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

type FarmNav = StackNavigationProp<RootStackParams>;

/**
 * My farms (Figma "Farms · Farm Owner"): the owner's farms on a map card and
 * as cards, each opening its Farm details, and "Add farm".
 */
export default function FarmScreen() {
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
                                actions={canEdit ? [{ label: 'Add a farm', onPress: () => navigation.navigate('FarmForm', { farmId: '' }) }] : undefined}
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
                        onPress={() => navigation.navigate('FarmForm', { farmId: '' })}
                    />
                </ActionBar>
            )}
        </View>
    )
}
