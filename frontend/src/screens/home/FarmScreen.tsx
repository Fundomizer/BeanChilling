import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import ListScreen from '../../components/common/ListScreen';
import ListRow from '../../components/common/ListRow';
import IconButton from '../../components/common/IconButton';
import { useFarms } from '../../hooks/useFarms';
import { Farm } from '../../types/FarmTypes';
import { RootStackParams } from '../../types/navigationTypes';
import { COLORS } from '../../styles/theme';

type FarmNav = StackNavigationProp<RootStackParams, 'Home'>;

export default function FarmScreen() {
    const navigation = useNavigation<FarmNav>()
    const { data, loading, error, reload } = useFarms()

    return (
        <ListScreen<Farm>
            title="My Farm"
            // Farm is a tab, so there is nothing on the stack to pop; the
            // chevron returns to the dashboard the way the designs imply.
            onBack={() => navigation.navigate('Home')}
            headerRight={
                <IconButton
                    name="plus"
                    label="Add a farm"
                    onPress={() => navigation.navigate('FarmForm', { farmId: '' })}
                />
            }
            items={data}
            loading={loading}
            error={error}
            onRetry={reload}
            keyExtractor={(item) => item.id}
            renderItem={(item) => (
                <ListRow
                    variant="card"
                    title={item.name}
                    // Both are blank until the backend adds the columns, and a
                    // blank one is simply not rendered.
                    body={item.ownerName}
                    meta={item.address}
                    image={item.imageUrl ? { uri: item.imageUrl } : undefined}
                    icon="sprout"
                    leadingShape="square"
                    onPress={() => navigation.navigate('FarmForm', { farmId: item.id })}
                    trailing={
                        <IconButton
                            name="pencil"
                            label={`Edit ${item.name}`}
                            onPress={() => navigation.navigate('FarmForm', { farmId: item.id })}
                            size={22}
                            color={COLORS.chevron}
                        />
                    }
                />
            )}
        />
    )
}
