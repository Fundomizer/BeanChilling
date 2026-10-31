import { FillLayer, LineLayer, ShapeSource } from '@maplibre/maplibre-react-native';
import { COLORS } from '../../styles/theme';

const FILL = { fillColor: COLORS.arabicaGreen, fillOpacity: 0.15 }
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
}

/**
 * The farm's outline on the map: a soft fill with an edge. Rendered as a child
 * of Map (inside the MapView) because MapLibre draws layers, not views.
 */
export default function FarmBoundaryLayer({ ring, draft = false, sourceId }: Props) {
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
    return (
        <ShapeSource id={id} shape={shape}>
            <FillLayer id={`${id}-fill`} style={draft ? DRAFT_FILL : FILL} />
            <LineLayer id={`${id}-line`} style={draft ? DRAFT_LINE : LINE} />
        </ShapeSource>
    )
}
