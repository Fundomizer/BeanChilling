import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { treeListSheetStyles as styles } from '../../styles/farm/treeListSheetStyle';
import { COLORS } from '../../styles/theme';
import { CoffeeTree } from '../../types/GISTypes';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { syncBadge } from '../../utils/syncBadge';
import { treeIdLabel, treeLabel, treePinLabel } from '../../utils/treeDisplayId';
import ActionButton from '../common/ActionButton';

interface TreeListSheetProps {
    visible: boolean;
    farmName: string;
    /** "Trees · SCP-01" when the farm has a code. */
    farmCode?: string;
    trees: CoffeeTree[];
    /** Sends the map to this tree and closes the sheet. */
    onLocate: (tree: CoffeeTree) => void;
    onClose: () => void;
    /** What to say when the farm has no trees; the default speaks to the owner. */
    emptyText?: string;
    /**
     * A pin that was tapped (Figma "Map · Tree selected"): the sheet shows only
     * that tree, with "View tree profile" instead of a list.
     */
    selected?: CoffeeTree | null;
    onViewProfile?: (tree: CoffeeTree) => void;
}

/** "Planted Apr 2, 2019", or that the date isn't known. */
function plantedLine(tree: CoffeeTree): string {
    const date = new Date(tree.datePlanted);
    if (Number.isNaN(date.getTime())) return 'Planting date not set';
    return `Planted ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

function TreeRow({ tree, onLocate }: { tree: CoffeeTree; onLocate?: () => void }) {
    const isArabica = tree.coffeeType === 'arabica';
    const id = treeIdLabel(tree) ?? treeLabel(tree);
    const content = (
        <>
            <View style={[styles.avatar, { backgroundColor: isArabica ? COLORS.rdArabica : COLORS.rdRobusta }]}>
                <Text style={styles.avatarLabel}>{treePinLabel(tree)}</Text>
            </View>
            <View style={styles.details}>
                <Text style={styles.name} numberOfLines={1}>{`${id} · ${isArabica ? 'Arabica' : 'Robusta'}`}</Text>
                {tree.syncState && <Text style={styles.pending}>{syncBadge(tree.syncState)?.label}</Text>}
                <Text style={styles.meta}>{formatCoordinates(tree.coordinates)}</Text>
                <Text style={styles.meta}>{plantedLine(tree)}</Text>
            </View>
            {onLocate && (
                <View style={styles.locate}>
                    <Text style={styles.locateLabel}>Locate</Text>
                    <MaterialDesignIcons name="arrow-right" size={20} color={COLORS.rdPrimary} />
                </View>
            )}
        </>
    );
    return onLocate ? (
        <Pressable style={styles.row} onPress={onLocate} accessibilityRole="button" accessibilityLabel={`Locate ${id}`}>
            {content}
        </Pressable>
    ) : (
        <View style={styles.row}>{content}</View>
    );
}

/**
 * The farm's documented trees as a list (Figma "Map · Trees sheet"), or the
 * one tree whose pin was tapped ("Map · Tree selected").
 *
 * The map answers "where", this answers "which": finding one tree among
 * hundreds of identical pins by eye is not a task worth giving a farmer.
 */
export default function TreeListSheet({
    visible,
    farmName,
    farmCode,
    trees,
    onLocate,
    onClose,
    emptyText = 'No trees documented yet. Use Add tree on the map to add the first one.',
    selected = null,
    onViewProfile,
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
                        <Text style={styles.title} numberOfLines={1}>
                            {selected ? 'Selected tree' : `Trees · ${farmCode ?? farmName}`}
                        </Text>
                        <Pressable style={styles.closeButton} onPress={onClose} accessibilityRole="button">
                            <MaterialDesignIcons name="chevron-down" size={20} color={COLORS.rdOnPrimaryContainer} />
                            <Text style={styles.closeLabel}>Close</Text>
                        </Pressable>
                    </View>

                    {selected ? (
                        <View style={[styles.selectedBody, { paddingBottom: 16 + bottomSpace }]}>
                            <TreeRow tree={selected} />
                            {onViewProfile && (
                                <ActionButton
                                    label="View tree profile"
                                    tone="brand"
                                    shape="pill"
                                    height={56}
                                    onPress={() => onViewProfile(selected)}
                                />
                            )}
                        </View>
                    ) : trees.length === 0 ? (
                        // Not inside a ScrollView, so nothing else pushes it clear of the phone's nav bar
                        <Text style={[styles.empty, { paddingBottom: styles.empty.paddingVertical + bottomSpace }]}>
                            {emptyText}
                        </Text>
                    ) : (
                        <ScrollView contentContainerStyle={[styles.list, { paddingBottom: 12 + bottomSpace }]}>
                            {trees.map((tree) => <TreeRow key={tree.id} tree={tree} onLocate={() => onLocate(tree)} />)}
                        </ScrollView>
                    )}
                </View>
            </View>
        </Modal>
    );
}
