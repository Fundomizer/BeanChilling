import { Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ActionButton from '../common/ActionButton';
import { Farm } from '../../types/FarmTypes';
import { COLORS } from '../../styles/theme';
import { farmCardStyles } from '../../styles/farm/farmCardStyle';

interface FarmCardProps {
    farm: Farm;
    onViewMap?: () => void;
    /** Omitted for a farm the user only has view access to. */
    onEdit?: () => void;
    hideButtons?: boolean;
}

/**
 * The four figures the card shows, in the order the designs put them.
 *
 * The two variety counts are tinted; the totals stay in the body colour.
 */
const STATS: { key: keyof Farm; label: string; tint?: string }[] = [
    { key: 'treeCount', label: 'Trees' },
    { key: 'area', label: 'Area' },
    { key: 'arabicaCount', label: 'Arabica', tint: COLORS.accentGreen },
    { key: 'robustaCount', label: 'Robusta', tint: COLORS.amber },
];

/**
 * One farm on the My Farms screen: name, where it is, its four headline
 * figures, and the things you can do with it (View Map for anyone, Edit only for the owner).
 *
 * Too much structure for a ListRow - that component is a single line of text
 * with a leading and a trailing slot, and this is a card with its own grid and
 * a button row.
 */
export default function FarmCard({ farm, onViewMap, onEdit, hideButtons = false }: FarmCardProps) {
    return (
        <View style={farmCardStyles.card}>
            <View style={farmCardStyles.identity}>
                <Text style={farmCardStyles.name}>{farm.name}</Text>

                {farm.access === 'viewer' && farm.ownerName ? (
                    <Text style={farmCardStyles.location}>Owned by {farm.ownerName}</Text>
                ) : null}

                {farm.address ? (
                    <View style={farmCardStyles.locationRow}>
                        <MaterialDesignIcons
                            name={'map-marker-outline' as never}
                            size={13}
                            color={COLORS.cardMeta}
                        />
                        <Text style={farmCardStyles.location}>{farm.address}</Text>
                    </View>
                ) : null}
            </View>

            <View style={farmCardStyles.statRow}>
                {STATS.map((stat) => (
                    <View key={stat.key} style={farmCardStyles.stat}>
                        {/* A dash rather than a zero when the backend sent nothing */}
                        <Text
                            style={[
                                farmCardStyles.statValue,
                                stat.tint ? { color: stat.tint } : null,
                            ]}
                        >
                            {(farm[stat.key] as string) || '\u2014'}
                        </Text>
                        <Text style={farmCardStyles.statLabel}>{stat.label}</Text>
                    </View>
                ))}
            </View>


            {
                !hideButtons &&
                (
                    <View style={farmCardStyles.actions}>
                        {/* Wrapped so the two buttons share the row evenly: ActionButton
                    sizes itself and carries no flex of its own. */}
                        {onViewMap && (<View style={farmCardStyles.action}>
                            <ActionButton
                                label="View Map"
                                icon="eye-outline"
                                tone="accent"
                                shape="pill"
                                onPress={onViewMap}
                            />
                        </View>
                        )}
                        {onEdit && (
                            <View style={farmCardStyles.action}>
                                <ActionButton
                                    label="Edit"
                                    icon="pencil-outline"
                                    shape="pill"
                                    onPress={onEdit}
                                />
                            </View>
                        )}
                    </View>
                )
            }
        </View>
    )
}
