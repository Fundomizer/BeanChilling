import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { treeListSheetStyles as styles } from '../../styles/farm/treeListSheetStyle';
import { COLORS } from '../../styles/theme';
import { CoffeeTree } from '../../types/GISTypes';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { formatDate } from '../../utils/dateFormatter';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { syncBadge } from '../../utils/syncBadge';

const CLOSE_GLYPH_SIZE = 16

interface TreeListSheetProps {
    visible: boolean;
    farmName: string;
    trees: CoffeeTree[];
    /** Sends the map to this tree and closes the sheet. */
    onLocate: (tree: CoffeeTree) => void;
    onClose: () => void;
}

/**
 * The farm's documented trees as a list.
 *
 * The map answers "where", this answers "which": finding one tree among
 * hundreds of identical pins by eye is not a task worth giving a farmer.
 */
// A little room under the last tree, so it and the phone's own navigation
// buttons aren't two targets touching edge to edge
const LAST_ROW_GAP = 12;

export default function TreeListSheet({
    visible,
    farmName,
    trees,
    onLocate,
    onClose,
}: TreeListSheetProps) {
    // The last tree in a long list can scroll clear of the phone's navigation bar
    const bottomSpace = useBottomSafeSpace();

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <Pressable style={styles.backdropTouchable} onPress={onClose} />

                <View style={styles.sheet}>
                    <View style={styles.dragHandle} />

                    <View style={styles.header}>
                        <Text style={styles.title} numberOfLines={1}>Trees - {farmName}</Text>

                        <Pressable style={styles.closeButton} onPress={onClose}>
                            <Text style={styles.closeLabel}>Close</Text>
                            <MaterialDesignIcons
                                name={'chevron-down' as never}
                                size={CLOSE_GLYPH_SIZE}
                                color={COLORS.menuLabel}
                            />
                        </Pressable>
                    </View>

                    {trees.length === 0 ? (
                        // Unlike the list below, this text isn't inside a ScrollView,
                        // so nothing else pushes it clear of the phone's nav bar
                        <Text style={[styles.empty, { paddingBottom: styles.empty.paddingVertical + bottomSpace }]}>
                            No trees documented yet. Use Add Coffee Tree on the map to add the first one.
                        </Text>
                    ) : (
                        <ScrollView contentContainerStyle={{ paddingBottom: LAST_ROW_GAP + bottomSpace }}>
                            {trees.map((tree) => {
                                const isArabica = tree.coffeeType === 'arabica'

                                return (
                                    <Pressable
                                        key={tree.id}
                                        style={styles.row}
                                        onPress={() => onLocate(tree)}
                                    >
                                        <View
                                            style={[
                                                styles.avatar,
                                                { backgroundColor: isArabica ? COLORS.arabicaGreen : COLORS.amber },
                                            ]}
                                        >
                                            <Text style={styles.avatarLabel}>
                                                {isArabica ? 'A' : 'R'}
                                            </Text>
                                        </View>

                                        <View style={styles.details}>
                                            <Text style={styles.name} numberOfLines={1}>{tree.name}</Text>
                                            {tree.syncState && (
                                                <Text style={styles.pending}>{syncBadge(tree.syncState)?.label}</Text>
                                            )}
                                            <Text style={styles.coordinates}>
                                                {formatCoordinates(tree.coordinates)}
                                            </Text>
                                        </View>

                                        <View style={styles.trailing}>
                                            <Text style={styles.planted}>{formatDate(tree.datePlanted)}</Text>
                                            <Text style={styles.locate}>Locate {'→'}</Text>
                                        </View>
                                    </Pressable>
                                )
                            })}
                        </ScrollView>
                    )}
                </View>
            </View>
        </Modal>
    );
}
