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
 * Coffee Tree type for importing mock data from json file from fixtures
 */
export type CoffeeTreeJSON = {
    coordinates: number[];
    id: number;
    name: string;
    coffeeType: string;
    farm: string;
    farmId: number;
    datePlanted: string;
    dateDocumented: string;
    treeAge: string;
    healthStatus: string;
    notes?: string;
    qrCode?: string;
}
