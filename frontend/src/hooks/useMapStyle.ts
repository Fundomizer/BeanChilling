import { useMemo, useState } from 'react';
import { getMapStyles } from '../services/gis/getMapStyles';
import { MapStyle } from '../types/GISTypes';

/**
 * Holds the map style a screen is showing, and steps through the rest.
 *
 * Both map screens offer the same switcher, so the cycling lives here rather
 * than being written twice - the two copies had already drifted apart.
 *
 * @param openingStyle The style to open on, by name. Defaults to the first.
 */
export function useMapStyle(openingStyle?: string) {
    const mapStyles = useMemo(() => getMapStyles(), [])

    const [index, setIndex] = useState(() =>
        Math.max(0, mapStyles.findIndex((style) => style.name === openingStyle)),
    )

    function cycleStyle() {
        setIndex((current) => (current + 1) % mapStyles.length)
    }

    const mapStyle: MapStyle = mapStyles[index]

    return { mapStyle, cycleStyle }
}
