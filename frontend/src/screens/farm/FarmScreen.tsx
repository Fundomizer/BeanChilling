import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ListScreen from '../../components/common/ListScreen';
import FarmCard from '../../components/farm/FarmCard';
import ActionButton from '../../components/common/ActionButton';
import { useFarms } from '../../hooks/useFarms';
import { Farm } from '../../types/FarmTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { farmScreenStyles } from '../../styles/farm/farmScreenStyle';

type FarmNav = StackNavigationProp<RootStackParams>;

export default function FarmScreen() {
    const navigation = useNavigation<FarmNav>()
    const { data, loading, error, reload } = useFarms()

    return (
        <View style={farmScreenStyles.root}>
            <ListScreen<Farm>
                title="My Farms"
                // A tab root: there is nothing on the stack to go back to
                left="none"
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
                        // Only the id crosses: the map resolves its own farm
                        // and trees rather than carrying them through the route.
                        onViewMap={() => navigation.navigate('ViewMap', { farmId: item.id })}
                        onEdit={() => navigation.navigate('FarmForm', { farmId: item.id })}
                    />
                )}
            />

            {/* Floats over the list, as the designs draw it */}
            <View style={farmScreenStyles.floatingAction}>
                <ActionButton
                    label="Add Farm"
                    icon="plus"
                    tone="accent"
                    onPress={() => navigation.navigate('FarmForm', { farmId: '' })}
                />
            </View>
        </View>
    )
}
