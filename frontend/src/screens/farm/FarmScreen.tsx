import { Pressable, ScrollView, Text, View } from 'react-native';
import { useCallback } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import AsyncState from '../../components/common/AsyncState';
import ScreenHeader from '../../components/common/ScreenHeader';
import RoasterFarmCard from '../../components/farm/RoasterFarmCard';
import FarmsMapPreview from '../../components/roaster/FarmsMapPreview';
import { useFarms } from '../../hooks/useFarms';
import { isFarmOwner } from '../../services/auth/session';
import { RootStackParams } from '../../types/navigationTypes';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { farmScreenStyles as styles } from '../../styles/farm/farmScreenStyle';
import { COLORS } from '../../styles/theme';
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
                        <Text style={roasterStyles.bodySecondary}>No farms yet. Add your first farm to start mapping its trees.</Text>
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

            {canEdit && (
                <Pressable
                    onPress={() => navigation.navigate('FarmForm', { farmId: '' })}
                    style={styles.fab}
                    accessibilityRole="button"
                >
                    <MaterialDesignIcons name="plus" size={24} color={COLORS.rdOnPrimary} />
                    <Text style={styles.fabLabel}>Add farm</Text>
                </Pressable>
            )}
        </View>
    )
}
