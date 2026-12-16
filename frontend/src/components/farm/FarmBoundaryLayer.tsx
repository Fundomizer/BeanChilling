import { FillLayer, LineLayer, ShapeSource } from '@maplibre/maplibre-react-native';
import { COLORS } from '../../styles/theme';

// No antialiasing: the kept ground can be many pieces side by side, and their
// antialiased edges showed as faint lines (a mesh of triangles) inside the farm
const FILL = { fillColor: COLORS.arabicaGreen, fillOpacity: 0.15, fillAntialias: false }
const DRAFT_FILL = { fillColor: COLORS.rdPrimary, fillOpacity: 0.2 }
const LINE = { lineColor: COLORS.arabicaGreenDeep, lineWidth: 2 }
const DRAFT_LINE = { lineColor: COLORS.rdOnPrimaryContainer, lineWidth: 2 }

type Props = {
    /** Corners in [lng, lat]. Fewer than 3 draws nothing; 3 or more draws a closed outline. */
    ring: [number, number][]
    /** The outline being edited, before it's saved (Figma "Edit boundary": brown fill, dark edge). */
    draft?: boolean
    /** Unique per farm, on a map that draws several farms' outlines at once. */
    sourceId?: string
    /** The ground the farm keeps where outlines overlap (nearest tree wins); filled instead of the whole outline when given. */
    claimed?: [number, number][][]
}

/**
 * The farm's outline on the map: a soft fill with an edge. Rendered as a child
 * of Map (inside the MapView) because MapLibre draws layers, not views.
 */
export default function FarmBoundaryLayer({ ring, draft = false, sourceId, claimed }: Props) {
    if (ring.length < 3) return null
    const closed = ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
        ? ring
        : [...ring, ring[0]]
    const shape: GeoJSON.Feature<GeoJSON.Polygon> = {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [closed] },
    }
    const id = sourceId ?? (draft ? 'farm-boundary-draft' : 'farm-boundary')
    // Where a neighbour's trees are nearer, that ground is not filled: the
    // outline still shows as the edge, the fill is what the farm keeps
    const fillShape: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> = claimed && claimed.length > 0 && !draft
        ? { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: claimed.map((piece) => [piece]) } }
        : shape
    return (
        <>
            <ShapeSource id={`${id}-claimed`} shape={fillShape}>
                <FillLayer id={`${id}-fill`} style={draft ? DRAFT_FILL : FILL} />
            </ShapeSource>
            <ShapeSource id={id} shape={shape}>
                <LineLayer id={`${id}-line`} style={draft ? DRAFT_LINE : LINE} />
            </ShapeSource>
        </>
    )
}
