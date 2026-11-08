import { useCallback, useEffect, useMemo, useRef, type ComponentProps } from "react";
import Map, { Marker, NavigationControl, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/styles/app-map.css";
import type { CoffeeTree, CoffeeTreeTypes } from "@/types/farms";

interface AppMapProps {
    mapProps?: Omit<ComponentProps<typeof Map>, "children">;
    navigationControlProps?: ComponentProps<typeof NavigationControl>;
    /** Pass a stable array (e.g. from state). A new array each render re-fits the map each time. */
    trees?: CoffeeTree[];
    /** Id of the highlighted tree. Controlled by the parent. */
    selectedTreeId?: CoffeeTree["id"] | null;
    /** Called with the clicked tree, or null when the empty map is clicked. */
    onSelectTree?: (tree: CoffeeTree | null) => void;
}

function hasCoordinates(tree: CoffeeTree): boolean {
    const [lng, lat] = tree.coordinates ?? [];
    return Number.isFinite(lng) && Number.isFinite(lat);
}

function getBounds(trees: CoffeeTree[]): [[number, number], [number, number]] {
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;

    for (const {
        coordinates: [lng, lat],
    } of trees) {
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

export function AppMap({ mapProps, navigationControlProps, trees = [], selectedTreeId = null, onSelectTree }: AppMapProps) {
    const mapRef = useRef<MapRef>(null);

    // A tree with no usable coordinates can't be pinned
    const pinnedTrees = useMemo(() => trees.filter(hasCoordinates), [trees]);

    const fitToTrees = useCallback(() => {
        const map = mapRef.current;
        if (!map || pinnedTrees.length === 0) return;
        map.fitBounds(getBounds(pinnedTrees), { padding: 64, maxZoom: 17, duration: 0 });
    }, [pinnedTrees]);

    // Re-fit when the trees change. On the first render the map instance doesn't exist yet,
    // so onLoad below covers that case.
    useEffect(() => {
        fitToTrees();
    }, [fitToTrees]);

    return (
        <Map
            {...mapProps}
            ref={mapRef}
            onLoad={(e) => {
                fitToTrees();
                mapProps?.onLoad?.(e);
            }}
            onClick={(e) => {
                onSelectTree?.(null); // clicking empty map clears the selection
                mapProps?.onClick?.(e);
            }}
        >
            <NavigationControl {...navigationControlProps} />

            {pinnedTrees.map((tree) => {
                const isSelected = tree.id === selectedTreeId;
                console.log("Adding tree: ", tree.id)
                return (
                    <Marker
                        key={tree.id}
                        longitude={tree.coordinates[0]}
                        latitude={tree.coordinates[1]}
                        anchor="bottom" // the pin's tip sits on the coordinate
                        style={{ zIndex: isSelected ? 10 : 1 }} // selected pin draws above its neighbours
                        onClick={(e) => {
                            e.originalEvent.stopPropagation(); // otherwise the map's onClick clears it again
                            onSelectTree?.(tree);
                        }}
                    >
                        <TreePin
                            type={tree.type}
                            isSelected={isSelected}
                            label={`Tree ${tree.treeNumber} (${tree.type})`}
                        />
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