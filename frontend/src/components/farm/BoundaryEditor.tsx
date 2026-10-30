import { MarkerView, PointAnnotation } from '@maplibre/maplibre-react-native';
import { Pressable, Text, View } from 'react-native';
import { boundaryEditorStyles as styles } from '../../styles/farm/boundaryEditorStyle';
import { Corner, edgeMidpoint } from '../../utils/boundaryEdit';

type Props = {
    corners: Corner[]
    /** The corner last touched: "−" removes it, and a map tap adds after it. */
    selected: number | null
    onSelect: (index: number) => void
    onMove: (index: number, to: Corner) => void
    /** "+" on an edge: a new corner at its midpoint, after corner `index`. */
    onInsertAfter: (index: number) => void
    onRemove: (index: number) => void
}

/**
 * The handles of Edit farm boundary (Figma "Map · Edit boundary"), drawn as
 * a child of Map: a round handle on each corner that can be held and dragged,
 * a "+" halfway along each edge to add a corner there, and a "−" by the
 * chosen corner to remove it. The outline itself is FarmBoundaryLayer.
 */
export default function BoundaryEditor({ corners, selected, onSelect, onMove, onInsertAfter, onRemove }: Props) {
    // An edge needs two corners; the closing edge only once there is a shape
    const edges = corners.length >= 3 ? corners.length : Math.max(0, corners.length - 1)

    return (
        <>
            {corners.map((corner, index) => (
                <PointAnnotation
                    // The key carries the position and whether it is chosen: the
                    // native handle is drawn once from its children, so a moved,
                    // removed or newly chosen corner needs a fresh one to show it
                    key={`corner-${index}-${corner[0]}-${corner[1]}-${selected === index}`}
                    id={`boundary-corner-${index}`}
                    coordinate={corner}
                    draggable
                    // Chosen by a tap only: choosing on drag start would redraw the
                    // handle (see the key) in the middle of the drag
                    onSelected={() => onSelect(index)}
                    onDragEnd={(payload) => {
                        const [lng, lat] = payload.geometry.coordinates
                        onMove(index, [lng, lat])
                    }}
                >
                    <View style={[styles.corner, selected === index && styles.cornerSelected]} />
                </PointAnnotation>
            ))}

            {Array.from({ length: edges }, (_, index) => (
                <MarkerView key={`mid-${index}`} coordinate={edgeMidpoint(corners, index)}>
                    <Pressable
                        onPress={() => onInsertAfter(index)}
                        style={styles.add}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel="Add a point on this line"
                    >
                        <Text style={styles.addLabel}>+</Text>
                    </Pressable>
                </MarkerView>
            ))}

            {selected !== null && corners[selected] && (
                // Anchored by its bottom-left at the corner, so the "−" in its
                // top-right sits up and to the right, clear of the handle
                <MarkerView
                    // A fresh view per corner, so the old "−" doesn't linger after a remove
                    key={`remove-${selected}-${corners.length}`}
                    coordinate={corners[selected]}
                    anchor={{ x: 0, y: 1 }}
                >
                    <View style={styles.removeWrap} pointerEvents="box-none">
                        <Pressable
                            onPress={() => onRemove(selected)}
                            style={styles.remove}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel="Remove this point"
                        >
                            <Text style={styles.removeLabel}>−</Text>
                        </Pressable>
                    </View>
                </MarkerView>
            )}
        </>
    );
}
