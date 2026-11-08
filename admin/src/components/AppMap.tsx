import { useCallback, useEffect, useMemo, useRef, type ComponentProps } from "react";
import type { Feature, Polygon } from "geojson";
import Map, { Layer, Marker, NavigationControl, Source, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/styles/app-map.css";
import type { CoffeeTree, CoffeeTreeTypes, LngLat } from "@/types/farms";

interface AppMapProps {
    mapProps?: Omit<ComponentProps<typeof Map>, "children">;
    navigationControlProps?: ComponentProps<typeof NavigationControl>;
    /** Pass a stable array (e.g. from state). A new array each render re-fits the map each time. */
    trees?: CoffeeTree[];
    /** Farm outline as [lng, lat] points in order. The last point connects back to the first. Also keep it stable. */
    boundary?: LngLat[] | null;
    selectedTreeId?: CoffeeTree["id"] | null;
    onSelectTree?: (tree: CoffeeTree | null) => void;
}


const BOUNDARY_FILL_PAINT = { "fill-color": "#2f6b3f", "fill-opacity": 0.18 };
const BOUNDARY_LINE_PAINT = { "line-color": "#14231a", "line-width": 2 };

function isValidPoint(point: unknown): point is LngLat {
    return (
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1])
    );
}

/**
 * Turns a list of points into a GeoJSON polygon. A polygon ring must start and end on the
 * same point, so the first point is repeated at the end. If the data already repeats it
 * (as your database sample does), nothing is added twice.
 * Returns null when there aren't enough valid points to form an area.
 */
function toPolygonFeature(boundary: LngLat[] | null | undefined): Feature<Polygon> | null {
    const points = (boundary ?? []).filter(isValidPoint).map(([lng, lat]): LngLat => [lng, lat]);
    if (points.length < 3) return null;

    const first = points[0];
    const last = points[points.length - 1];
    const isClosed = first[0] === last[0] && first[1] === last[1];
    const open = isClosed ? points.slice(0, -1) : points;
    if (open.length < 3) return null; // e.g. a "closed" ring that only has two distinct points

    return {
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: [[...open, open[0]]] },
    };
}

function hasCoordinates(tree: CoffeeTree): boolean {
    const [lng, lat] = tree.coordinates ?? [];
    return Number.isFinite(lng) && Number.isFinite(lat);
}

function getBounds(points: LngLat[]): [LngLat, LngLat] {
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;

    for (const [lng, lat] of points) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
    }
    return [
        [minLng, minLat],
        [maxLng, maxLat],
    ];
}

export function AppMap({
    mapProps,
    navigationControlProps,
    trees = [],
    boundary,
    selectedTreeId = null,
    onSelectTree,
}: AppMapProps) {
    const mapRef = useRef<MapRef>(null);

    const pinnedTrees = useMemo(() => trees.filter(hasCoordinates), [trees]);
    const boundaryFeature = useMemo(() => toPolygonFeature(boundary), [boundary]);

    // Frame the boundary and the trees together, so neither ends up off screen.
    const fitPoints = useMemo<LngLat[]>(
        () => [...(boundaryFeature?.geometry.coordinates[0] as LngLat[] | undefined ?? []), ...pinnedTrees.map((t) => t.coordinates)],
        [boundaryFeature, pinnedTrees],
    );

    const fitToContent = useCallback(() => {
        const map = mapRef.current;
        if (!map || fitPoints.length === 0) return;
        map.fitBounds(getBounds(fitPoints), { padding: 64, maxZoom: 17, duration: 0 });
    }, [fitPoints]);

    useEffect(() => {
        fitToContent();
    }, [fitToContent]);

    return (
        <Map
            {...mapProps}
            ref={mapRef}
            onLoad={(e) => {
                fitToContent();
                mapProps?.onLoad?.(e);
            }}
            onClick={(e) => {
                onSelectTree?.(null);
                mapProps?.onClick?.(e);
            }}
        >
            <NavigationControl {...navigationControlProps} />

            {boundaryFeature && (
                <Source id="farm-boundary" type="geojson" data={boundaryFeature}>
                    <Layer id="farm-boundary-fill" type="fill" paint={BOUNDARY_FILL_PAINT} />
                    <Layer
                        id="farm-boundary-line"
                        type="line"
                        layout={{ "line-join": "round" }}
                        paint={BOUNDARY_LINE_PAINT}
                    />
                </Source>
            )}

            {pinnedTrees.map((tree) => {
                const isSelected = tree.id === selectedTreeId;
                return (
                    <Marker
                        key={tree.id}
                        longitude={tree.coordinates[0]}
                        latitude={tree.coordinates[1]}
                        anchor="bottom"
                        style={{ zIndex: isSelected ? 10 : 1 }}
                        onClick={(e) => {
                            e.originalEvent.stopPropagation();
                            onSelectTree?.(tree);
                        }}
                    >
                        <TreePin type={tree.type} isSelected={isSelected} label={`Tree ${tree.treeNumber} (${tree.type})`} />
                    </Marker>
                );
            })}
        </Map>
    );
}

const TYPE_LETTER: Record<CoffeeTreeTypes, string> = {
    arabica: "a",
    robusta: "r",
};

interface TreePinProps {
    type: CoffeeTreeTypes;
    isSelected?: boolean;
    /** Accessible name, read by screen readers. */
    label: string;
}

export function TreePin({ type, isSelected = false, label }: TreePinProps) {
    return (
        <button
            type="button"
            className={`tree-pin${isSelected ? " is-selected" : ""}`}
            aria-label={label}
            aria-pressed={isSelected}
        >
            <svg viewBox="0 0 32 42" width="32" height="42" aria-hidden="true">
                <path d="M16 2C8.3 2 2 8.2 2 15.8 2 25.8 16 40 16 40s14-14.2 14-24.2C30 8.2 23.7 2 16 2z" />
                <text x="16" y="16" textAnchor="middle" dominantBaseline="central">
                    {TYPE_LETTER[type]}
                </text>
            </svg>
        </button>
    );
}