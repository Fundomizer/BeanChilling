import { MarkerView, PointAnnotation } from '@maplibre/maplibre-react-native';
import { Pressable, Text, View } from 'react-native';
import { boundaryEditorStyles as styles } from '../../styles/farm/boundaryEditorStyle';
import { Corner, edgeMidpoint } from '../../utils/boundaryEdit';

type Props = {
    corners: Corner[]
    /** The corner last touched: "Remove point" in the bar removes it, and a map tap adds after it. */
    selected: number | null
    onSelect: (index: number) => void
    onMove: (index: number, to: Corner) => void
    /** "+" on an edge: a new corner at its midpoint, after corner `index`. */
    onInsertAfter: (index: number) => void
}

/**
 * The handles of Edit farm boundary (Figma "Map · Edit boundary"), drawn as
 * a child of Map: a round handle on each corner that can be held and dragged,
 * and a "+" halfway along each edge to add a corner there. The outline itself
 * is FarmBoundaryLayer.
 *
 * Every handle is a 48dp touch target around a smaller dot (Fitts's law: a
 * finger on a map misses a 22dp dot often). Removing a point lives in the
 * bottom bar, a wide button in thumb reach, instead of a small "−" squeezed
 * next to the handle where it was easy to hit the corner or a "+" instead.
 */
export default function BoundaryEditor({ corners, selected, onSelect, onMove, onInsertAfter }: Props) {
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
                    {/* The clear 48dp box is the touch area; the dot is what shows */}
                    <View style={styles.cornerTarget}>
                        <View style={[styles.corner, selected === index && styles.cornerSelected]} />
                    </View>
                </PointAnnotation>
            ))}

            {Array.from({ length: edges }, (_, index) => (
                <MarkerView key={`mid-${index}`} coordinate={edgeMidpoint(corners, index)}>
                    <Pressable
                        onPress={() => onInsertAfter(index)}
                        style={styles.addTarget}
                        accessibilityRole="button"
                        accessibilityLabel="Add a point on this line"
                    >
                        <View style={styles.add}>
                            <Text style={styles.addLabel}>+</Text>
                        </View>
                    </Pressable>
                </MarkerView>
            ))}
        </>
    );
}
