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
    qrCode?: string,

    /** Relative API URLs for the photographs in Dropbox; see services/photos/photoStorage.ts. */
    treePhotoUrl?: string | null,
    leafPhotoUrl?: string | null,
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
    qrCode?: string;
    treePhotoUrl?: string | null;
    leafPhotoUrl?: string | null;
}
