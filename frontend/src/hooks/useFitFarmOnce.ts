import { RefObject, useEffect, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import { frameCoordinates } from '../utils/mapFraming';
import { FARM_FIT_MAX_ZOOM } from '../utils/farmMapTrees';

/**
 * Once a farm's outline and trees have loaded, moves the map once so the
 * whole farm fits: the outline when it has one (it surrounds the trees),
 * otherwise the trees. A fixed opening zoom showed small farms as a pile of
 * pins with the outline hidden under them, and big ones cut off.
 *
 * `points` is null until everything has loaded; the user's own panning
 * afterwards is never overridden.
 */
/** Space kept between the outermost trees and the map's edges, in dp. */
export const FIT_MARGIN = { x: 44, y: 64 }

export function useFitFarmOnce(
    cameraRef: RefObject<CameraRef | null>,
    points: [number, number][] | null,
    minZoom: number,
    /** Height the map doesn't get: the header, a footer bar. */
    chromeHeight = 150,
) {
    const { width, height } = useWindowDimensions()
    const done = useRef(false)
    useEffect(() => {
        if (done.current || !points || points.length === 0) return
        // Margins clear a pin (18dp radius) plus its selection ring, so the outer
        // trees aren't cut at the edge (QA C-list: edge pins cropped).
        const frame = frameCoordinates(points, { width, height: height - chromeHeight }, FIT_MARGIN, FARM_FIT_MAX_ZOOM)
        if (!frame.centre) return
        const centre = frame.centre
        // The map may still be mounting (it waits for the farm): try again
        // shortly until its camera is there, then move once
        let tries = 0
        let timer: ReturnType<typeof setTimeout>
        const attempt = () => {
            const camera = cameraRef.current
            if (!camera) {
                if (++tries < 20) timer = setTimeout(attempt, 150)
                return
            }
            done.current = true
            camera.setCamera({ centerCoordinate: centre, zoomLevel: Math.max(frame.zoom, minZoom), animationMode: 'easeTo', animationDuration: 400 })
            // Replace the move once played, or MapLibre replays it on a re-render
            timer = setTimeout(() => cameraRef.current?.setCamera({}), 700)
        }
        // A beat after mounting, so the map has its size before it is moved
        timer = setTimeout(attempt, 300)
        return () => clearTimeout(timer)
    }, [points, cameraRef, width, height, chromeHeight, minZoom])
}

/** What to fit: the outline if there is one, else the trees; null while either is still loading. */
export function farmFitPoints(
    boundary: { polygon: [number, number][] | null } | null | undefined,
    trees: { coordinates: [number, number] }[] | null | undefined,
): [number, number][] | null {
    if (boundary === undefined || boundary === null || !trees) return null
    if (boundary.polygon?.length) return boundary.polygon
    return trees.length ? trees.map((tree) => tree.coordinates) : null
}
