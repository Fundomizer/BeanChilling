import { Annotation, MapStyle } from "../types/gisTypes"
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
export function fetchMapAnnotations(): Annotation[] {
    // TODO this should call the API endpoint of the Flask server
    const annotation1: Annotation = {
        coordinates: [120.599, 16.402],
        title: "Coffee farm"
    }

    const annotation2: Annotation = {
        coordinates: [120.60096991856136, 16.399443335821246],
        title: "Another farm"
    }

    return [annotation1, annotation2]
}

/**
 * Adds or Persists a new annotation.
 */
export function createMapAnnotation(annotation: Annotation) {
    console.log("New annotation: ", annotation)
}