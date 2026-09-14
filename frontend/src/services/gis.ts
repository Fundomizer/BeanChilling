import { CoffeeTree, MapStyle } from "../types/gisTypes"
import { MAPTILER_VECTOR_MAP_KEY } from "../utils/loadEnv"

/**
 * Returns a list of available map styles.
 */
export function fetchMapStyles(): MapStyle[] {
    // TODO change this to the actual requesting/fetching of map styles from the server
    // TODO this should call the API endpoint of the Flask server
    // TODO the API key should be put in the server side
    const base: MapStyle = {
        name: "Base Map",
        URL: `https://api.maptiler.com/maps/base-v4/style.json?key=${MAPTILER_VECTOR_MAP_KEY}`
    }

    const topo: MapStyle = {
        name: "Topo Map",
        URL: `https://api.maptiler.com/maps/topo-v4/style.json?key=${MAPTILER_VECTOR_MAP_KEY}`
    }

    const satellite: MapStyle = {
        name: "Satellite Map",
        URL: `https://api.maptiler.com/maps/hybrid-v4/style.json?key=${MAPTILER_VECTOR_MAP_KEY}`
    }

    return [base, topo, satellite]
}


/**
 * Returns a list of annotations.
 */
export function fetchMapAnnotations(): CoffeeTree[] {
    // TODO this should call the API endpoint of the Flask server
export function fetchFarms(): Farm[] {
    // TODO this should call the API endpoint of the Flask server

    return [
        {
            id: 1,
            name: "Bukidnon Highland Farm",
            address: "Bukidnon, Mindanao",
            areaHectares: 42000, // ~4.2 ha
            treeCount: 847,
            arabicaCount: 610,
            robustaCount: 237,
        },
        {
            id: 2,
            name: "Lantapan Plot B",
            address: "Lantapan, Bukidnon",
            areaHectares: 18500, // ~1.85 ha
            treeCount: 312,
            arabicaCount: 90,
            robustaCount: 222,
        },
        {
            id: 3,
            name: "Sitio Kibangay Farm",
            address: "Malaybalay, Bukidnon",
            areaHectares: 65000, // ~6.5 ha
            treeCount: 1204,
            arabicaCount: 980,
            robustaCount: 224,
        },
    ]
}

/**
 * Adds or Persists a new annotation.
 */
export function createMapAnnotation(annotation: CoffeeTree) {
    console.log("New annotation: ", annotation)
}