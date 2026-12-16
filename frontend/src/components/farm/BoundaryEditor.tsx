import { MarkerView, PointAnnotation } from '@maplibre/maplibre-react-native';
import { Platform, Pressable, Text, View } from 'react-native';
import { boundaryEditorStyles as styles } from '../../styles/farm/boundaryEditorStyle';
import { Corner, edgeMidpoint } from '../../utils/boundaryEdit';
import { metersBetween } from '../../utils/pinHitTest';

type Props = {
    corners: Corner[]
    /** The corner last touched: "Remove point" in the bar removes it, and a map tap adds after it. */
    selected: number | null
    onSelect: (index: number) => void
    onMove: (index: number, to: Corner) => void
    /** While a corner is held and dragged: where it is now, so the outline can follow the finger. */
    onDragging?: (index: number, to: Corner | null) => void
    /**
     * How far (metres on the ground) a point may shift and still count as a
     * tap: about 12dp at the current zoom. A real finger always slides a
     * little, and those taps used to nudge the point instead of picking it.
     */
    tapSlopMetres?: number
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
export default function BoundaryEditor({ corners, selected, onSelect, onMove, onDragging, onInsertAfter, tapSlopMetres = 0 }: Props) {
    // An edge needs two corners; the closing edge only once there is a shape
    const edges = corners.length >= 3 ? corners.length : Math.max(0, corners.length - 1)

    return (
        <>
            {corners.map((corner, index) => {
                // The key carries the position and whether it is chosen: the
                // native handle is drawn once from its children, so a moved,
                // removed or newly chosen corner needs a fresh one to show it.
                // The native id is the same key: with one id per index, the old
                // handle and its replacement shared an id, the native side
                // dropped the new one, and a moved corner vanished, leaving two
                // "+" in a row with no point between them (Robe, Nov 12)
                const key = `corner-${index}-${corner[0]}-${corner[1]}-${selected === index}`
                return (
                <PointAnnotation
                    key={key}
                    id={`boundary-${key}`}
                    coordinate={corner}
                    draggable
                    // Chosen by a tap only: choosing on drag start would redraw the
                    // handle (see the key) in the middle of the drag
                    onSelected={() => onSelect(index)}
                    // The outline follows the held point, not only the line to the
                    // next corner once it is let go
                    onDrag={(payload) => {
                        const [lng, lat] = payload.geometry.coordinates
                        onDragging?.(index, [lng, lat])
                    }}
                    onDragEnd={(payload) => {
                        const [lng, lat] = payload.geometry.coordinates
                        onDragging?.(index, null)
                        // A tiny slide is a tap: pick the point, leave it where it was
                        if (metersBetween(corner, [lng, lat]) <= tapSlopMetres) {
                            onSelect(index)
                            return
                        }
                        onMove(index, [lng, lat])
                    }}
                >
                    {/* The clear 48dp box is the touch area; the dot is what shows */}
                    <View style={styles.cornerTarget}>
                        <View style={[styles.corner, selected === index && styles.cornerSelected]} />
                    </View>
                </PointAnnotation>
                )
            })}

            {Array.from({ length: edges }, (_, index) => (
                <MarkerView key={`mid-${index}`} coordinate={edgeMidpoint(corners, index)}>
                    <Pressable
                        // Android: the map's tap adds the point (MapScreen's
                        // handleBoundaryMapPress); a "+" that took the touch
                        // itself lost it whenever the finger moved at all
                        pointerEvents={Platform.OS === 'android' ? 'none' : 'auto'}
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
