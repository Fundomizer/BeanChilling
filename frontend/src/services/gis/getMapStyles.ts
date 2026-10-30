import { MapStyle } from "../../types/GISTypes"
import { MAPTILER_VECTOR_MAP_KEY } from "../../utils/loadEnv"

/**
 * A style with no tiles, only a plain ground, used when frontend/.env has no
 * MapTiler key. Without it every MapTiler style fails to load: the map stays
 * black and draws no pins or outline, so nothing on it can be checked.
 */
const PLAIN_GROUND = JSON.stringify({
    version: 8,
    sources: {},
    layers: [{ id: 'ground', type: 'background', paint: { 'background-color': '#E6E0DA' } }],
})

/**
 * Returns a list of available map styles.
 */
export function getMapStyles(): MapStyle[] {
    const styles = mapTilerStyles()
    return MAPTILER_VECTOR_MAP_KEY ? styles : styles.map((style) => ({ ...style, URL: PLAIN_GROUND }))
}

function mapTilerStyles(): MapStyle[] {
    // TODO change this to the actual requesting/fetching of map styles from the server
    // TODO this should call the API endpoint of the Flask server
    // TODO the API key should be put in the server side
    const base: MapStyle = {
        name: "Base Map",
        URL: `https://api.maptiler.com/maps/base-v4/style.json?key=${MAPTILER_VECTOR_MAP_KEY}`,
        icon: "map-outline",
    }

    const topo: MapStyle = {
        name: "Topo Map",
        URL: `https://api.maptiler.com/maps/topo-v4/style.json?key=${MAPTILER_VECTOR_MAP_KEY}`,
        icon: "terrain",
    }

    const satellite: MapStyle = {
        name: "Satellite Map",
        URL: `https://api.maptiler.com/maps/hybrid-v4/style.json?key=${MAPTILER_VECTOR_MAP_KEY}`,
        icon: "satellite-variant",
    }

    return [base, topo, satellite]
}