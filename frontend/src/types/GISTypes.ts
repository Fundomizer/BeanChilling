import { Image } from "react-native"

export type MapStyle = {
    name: string,
    URL: string,
    Icon?: Image
}

export type CoffeeTree = {
    coordinates: [number, number],
    id: string | number,
    name: string,
    coffeeType: "arabica" | "robusta",
    farm: string,
    datePlanted: string,
    dateDocumented: string,
    treeAge: string,
    healthStatus: "healthy" | "monitor" | "diseased" | "unknown",    
    notes?: string,
    qrCode?: string,

    // TODO may need to change the data type here to a proper image
    treePhotoUri?: string,
    leafPhotoUri?: string,
}