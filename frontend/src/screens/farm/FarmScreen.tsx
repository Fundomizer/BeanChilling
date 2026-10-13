import { View } from 'react-native';
import { useCallback } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ListScreen from '../../components/common/ListScreen';
import FarmCard from '../../components/farm/FarmCard';
import ActionButton from '../../components/common/ActionButton';
import { useFarms } from '../../hooks/useFarms';
import { isFarmOwner, isGuest } from '../../services/auth/session';
import { Farm } from '../../types/FarmTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { farmScreenStyles } from '../../styles/farm/farmScreenStyle';

type FarmNav = StackNavigationProp<RootStackParams>;

export default function FarmScreen() {
    const navigation = useNavigation<FarmNav>()
    const { data, loading, error, reload } = useFarms()
    // Roasters browse the farms shared with them; only owners add or edit
    const canEdit = isFarmOwner()
    // Without an account this screen is opened from the welcome screen, not a
    // tab, so it needs a way back there
    const guest = isGuest()

    /**
     * The form opens on top of this screen rather than replacing it, so coming
     * back does not remount and would otherwise show the list as it was before
     * the edit. Refetching on focus keeps it honest.
     */
    useFocusEffect(
        useCallback(() => {
            reload()
        }, [reload]),
    )

    return (
        <View style={farmScreenStyles.root}>
            <ListScreen<Farm>
                title={canEdit ? 'My Farms' : 'Farms'}
                left={guest ? 'back' : 'none'}
                onBack={guest ? () => navigation.goBack() : undefined}
                align="left"
                items={data}
                loading={loading}
                error={error}
                onRetry={reload}
                keyExtractor={(item) => item.id}
                contentInset="inset"
                renderItem={(item) => (
                    <FarmCard
                        farm={item}
                        onViewMap={() => navigation.navigate('ViewMap', { farmId: item.id })}
                        onEdit={
                            canEdit && item.access === 'owner'
                                ? () => navigation.navigate('FarmForm', { farmId: item.id })
                                : undefined
                        }
                    />
                )}
            />

            {canEdit && (
                <View style={farmScreenStyles.floatingAction}>
                    <ActionButton
                        label="Add Farm"
                        icon="plus"
                        tone="accent"
                        onPress={() => navigation.navigate('FarmForm', { farmId: '' })}
                    />
                </View>
            )}
        </View>
    )
}
