import { Annotation, MapStyle } from "../types/gisTypes"
import { MAPTILER_VECTOR_MAP_KEY } from "../utils/LoadEnv"

export function getMapStyles(): MapStyle[] {
    // TODO change this to the actual requesting/fetching of map styles from the server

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

export function getMapAnnotation(): Annotation[] {
    const annotation1: Annotation = {
        coordinates: [120.599, 16.402],
        title: "Sample annotation 1"
    }

    const annotation2: Annotation = {
        coordinates: [120.700, 16.402],
        title: "Sample annotation 2"
    }

    return [annotation1, annotation2]
}

export function createMapAnnotation(annotation : Annotation) {
    console.log("New annotation: ", annotation)
}