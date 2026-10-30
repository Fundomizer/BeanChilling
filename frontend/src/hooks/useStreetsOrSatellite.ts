import { useMemo, useState } from 'react';
import { getMapStyles } from '../services/gis/getMapStyles';
import { MapStyle } from '../types/GISTypes';

/**
 * The roaster maps offer two looks, streets and satellite, behind one pill
 * that names the look it switches to.
 */
export function useStreetsOrSatellite(): { mapStyle: MapStyle; toggleLabel: string; toggle: () => void } {
    const [streets, satellite] = useMemo(() => {
        const styles = getMapStyles()
        return [styles[0], styles.find((style) => style.icon === 'satellite-variant') ?? styles[styles.length - 1]]
    }, [])
    const [showSatellite, setShowSatellite] = useState(false)

    return {
        mapStyle: showSatellite ? satellite : streets,
        toggleLabel: showSatellite ? 'Streets' : 'Satellite',
        toggle: () => setShowSatellite((current) => !current),
    }
}
