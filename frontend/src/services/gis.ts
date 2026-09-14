import { CoffeeTree, Farm, MapStyle } from "../types/gisTypes"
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
export function fetchCoffeeMarkers(farmId: number): CoffeeTree[] {
    // TODO this should call the API endpoint of the Flask server

    // Farm 1 — Bukidnon Highland Farm
    const farm1: CoffeeTree[] = [
        {
            coordinates: [120.599, 16.402],
            id: 1,
            farmId: 1,
            name: "Robusta1",
            coffeeType: "robusta",
            farm: "Bukidnon Highland Farm",
            datePlanted: "May 8, 2020",
            dateDocumented: "May 8, 2020",
            treeAge: "2 years",
            healthStatus: "unknown",
            qrCode: "demo-qr1",
            notes: "Need to get this checked out"
        },
        {
            coordinates: [120.60096991856136, 16.399443335821246],
            id: 2,
            farmId: 1,
            name: "Arabica1",
            farm: "Bukidnon Highland Farm",
            coffeeType: "arabica",
            datePlanted: "May 9, 2020",
            dateDocumented: "May 9, 2020",
            treeAge: "2 years",
            healthStatus: "healthy",
            qrCode: "demo-qr2"
        },
        {
            coordinates: [120.60250124, 16.40130552],
            id: 3,
            farmId: 1,
            name: "Arabica2",
            farm: "Bukidnon Highland Farm",
            coffeeType: "arabica",
            datePlanted: "June 2, 2021",
            dateDocumented: "June 2, 2021",
            treeAge: "1 year",
            healthStatus: "healthy",
            qrCode: "demo-qr3",
            notes: "Leaves showing slight discoloration"
        },]

    // Farm 2 — Lantapan Plot B
    const farm2: CoffeeTree[] = [{
        coordinates: [125.06231, 8.12345],
        id: 4,
        farmId: 2,
        name: "Robusta2",
        farm: "Lantapan Plot B",
        coffeeType: "robusta",
        datePlanted: "March 15, 2022",
        dateDocumented: "March 15, 2022",
        treeAge: "8 months",
        healthStatus: "healthy",
        qrCode: "demo-qr4"
    },
    {
        coordinates: [125.06305, 8.12410],
        id: 5,
        farmId: 2,
        name: "Robusta3",
        farm: "Lantapan Plot B",
        coffeeType: "robusta",
        datePlanted: "March 18, 2022",
        dateDocumented: "March 18, 2022",
        treeAge: "8 months",
        healthStatus: "diseased",
        qrCode: "demo-qr5",
        notes: "Possible leaf rust — flagged for inspection"
    },]

    // Farm 3 — Sitio Kibangay Farm
    const farm3: CoffeeTree[] = [{
        coordinates: [125.12788, 8.15731],
        id: 6,
        farmId: 3,
        name: "Arabica3",
        farm: "Sitio Kibangay Farm",
        coffeeType: "arabica",
        datePlanted: "January 10, 2019",
        dateDocumented: "January 10, 2019",
        treeAge: "5 years",
        healthStatus: "healthy",
        qrCode: "demo-qr6"
    },
    {
        coordinates: [125.12850, 8.15680],
        id: 7,
        farmId: 3,
        name: "Arabica4",
        farm: "Sitio Kibangay Farm",
        coffeeType: "arabica",
        datePlanted: "January 12, 2019",
        dateDocumented: "January 12, 2019",
        treeAge: "5 years",
        healthStatus: "unknown",
        qrCode: "demo-qr7"
    },
    {
        coordinates: [125.12905, 8.15602],
        id: 8,
        farmId: 3,
        name: "Robusta4",
        farm: "Sitio Kibangay Farm",
        coffeeType: "robusta",
        datePlanted: "February 20, 2020",
        dateDocumented: "February 20, 2020",
        treeAge: "3 years",
        healthStatus: "healthy",
        qrCode: "demo-qr8"
    },]

    switch (farmId) {
        case 1:
            return farm1;
        case 2:
            return farm2;
        case 3:
            return farm3;
        default:
            return []
    }


}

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