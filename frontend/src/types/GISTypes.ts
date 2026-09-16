import { Image } from "react-native"

export type MapStyle = {
    name: string,
    URL: string,
    Icon?: Image
}

export type CoffeeTree = {
    coordinates: [number, number],
    id: string | number, // TODO change this to its proper variable type later on
    name: string,
    coffeeType: "arabica" | "robusta",
    farm: string,
    farmId: string | number, // TODO change this to its proper variable type later on
    datePlanted: Date,
    dateDocumented: Date,
    treeAge: string,
    healthStatus: "healthy" | "monitor" | "diseased" | "unknown",
    notes?: string,
    qrCode?: string,

    // TODO may need to change the data type here to a proper image
    treePhotoUri?: string,
    leafPhotoUri?: string,
}

/**
 * The map's view of a farm: its pins and bounds.
 *
 * Named apart from the Farm in FarmTypes.ts, which is the farm contract the
 * rest of the app uses. Only the map needs this shape.
 */
export type GisFarm = {
    id: number,
    name: string,
    address: string,
    areaHectares: number, // TODO remove this if areaSquare is not applicable
    treeCount: number,
    arabicaCount: number,
    robustaCount: number,
    trees: Array<CoffeeTree>;

    // TODO keep this as optional values for now
    bounds?: number
    coordinates?: [number, number]
}